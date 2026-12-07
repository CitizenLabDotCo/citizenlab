import ts from "typescript";

import { calleeName, parseSource, positionOf, walk } from "./ast.ts";
import type { Diagnostic, MessageCatalogues } from "./types.ts";

/**
 * Static checks on a block's source.
 *
 * This is a net for accidents and a steering signal for the model, not a security
 * boundary: a bundle runs in the same realm as the app, so source checks can be
 * evaded by anyone determined to. The trust model — the feature flag, and authoring
 * limited to staff — is the boundary.
 */

/** Globals a block has no business touching. */
const FORBIDDEN_IDENTIFIERS: Record<string, { rule: string; message: string }> =
  {
    fetch: {
      rule: "no-network",
      message:
        "Direct network access is not allowed. Read data with useReportingData from gv-sdk.",
    },
    XMLHttpRequest: {
      rule: "no-network",
      message: "XMLHttpRequest is not allowed.",
    },
    WebSocket: { rule: "no-network", message: "WebSocket is not allowed." },
    EventSource: { rule: "no-network", message: "EventSource is not allowed." },
    RTCPeerConnection: {
      rule: "no-network",
      message: "RTCPeerConnection is not allowed.",
    },
    RTCDataChannel: {
      rule: "no-network",
      message: "RTCDataChannel is not allowed.",
    },
    eval: { rule: "no-eval", message: "eval is not allowed." },
    Function: {
      rule: "no-eval",
      message: "The Function constructor is not allowed.",
    },
    window: {
      rule: "no-globals",
      message: "window is not available to a block. Use the gv-sdk hooks.",
    },
    document: {
      rule: "no-globals",
      message: "document is not available to a block. Render with JSX instead.",
    },
    localStorage: {
      rule: "no-storage",
      message: "localStorage is not allowed.",
    },
    sessionStorage: {
      rule: "no-storage",
      message: "sessionStorage is not allowed.",
    },
    indexedDB: { rule: "no-storage", message: "indexedDB is not allowed." },
  };

const MESSAGE_LOOKUP = "msg";

/** `x as const` narrows a literal; it asserts nothing about a value's type. */
const isAsConst = (node: ts.AsExpression, sourceFile: ts.SourceFile): boolean =>
  ts.isTypeReferenceNode(node.type) &&
  node.type.typeName.getText(sourceFile) === "const";

const isJsxText = (node: ts.Node): node is ts.JsxText => ts.isJsxText(node);

/** Runs of two or more letters: what a word is, for the purpose below. */
const WORDS = /[A-Za-z]{2,}/g;

/**
 * Whether a string literal reads as something a person was meant to read.
 *
 * A block's source is full of strings that are not copy — column names, CSS
 * values, ids, the values of an enum — so the test is for words rather than for
 * letters: a label reads as a phrase, "0 0 12px" and "rgba(0, 0, 0, .1)" do not.
 *
 * A token with no space in it is an identifier, whatever separates its parts:
 * `native_survey`, `space-between` and `en-GB` each read as two words but none
 * is a phrase. Only a single capitalised word ("Ideas") is copy on its own.
 */
const looksLikeCopy = (text: string): boolean => {
  const trimmed = text.trim();
  if (trimmed.length === 0) return false;
  if (!/\s/.test(trimmed)) return /^[A-Z][a-z]+$/.test(trimmed);

  return (trimmed.match(WORDS) ?? []).length > 1;
};

/** `a === b` and its three siblings. */
const isEquality = (node: ts.Node): boolean =>
  ts.isBinaryExpression(node) &&
  [
    ts.SyntaxKind.EqualsEqualsEqualsToken,
    ts.SyntaxKind.ExclamationEqualsEqualsToken,
    ts.SyntaxKind.EqualsEqualsToken,
    ts.SyntaxKind.ExclamationEqualsToken,
  ].includes(node.operatorToken.kind);

/**
 * Methods that test a string against the data rather than show it: `===` written
 * as a call. `indexOf` and `startsWith` belong here for the same reason
 * `includes` does, so the set is named rather than special-cased.
 */
const COMPARISON_METHODS = new Set([
  "includes",
  "indexOf",
  "lastIndexOf",
  "startsWith",
  "endsWith",
  "has",
]);

const isComparisonCall = (node: ts.Node): node is ts.CallExpression =>
  ts.isCallExpression(node) &&
  ts.isPropertyAccessExpression(node.expression) &&
  COMPARISON_METHODS.has(node.expression.name.text);

/**
 * `row.tags.includes('Public space')`, and the list in
 * `['Approved', 'Rejected'].includes(row.status)` — searched, so its entries are
 * operands too.
 */
const isComparisonOperand = (node: ts.StringLiteral): boolean => {
  const parent = node.parent;
  if (isComparisonCall(parent)) return parent.arguments.includes(node);

  return (
    ts.isArrayLiteralExpression(parent) &&
    ts.isPropertyAccessExpression(parent.parent) &&
    parent.parent.expression === parent &&
    isComparisonCall(parent.parent.parent)
  );
};

/**
 * Anywhere under a JSX attribute, however deep: an attribute is configuration,
 * including the object in style={{ ... }} and the arms of a ternary inside it.
 */
const insideJsxAttribute = (node: ts.Node): boolean => {
  for (let at: ts.Node | undefined = node.parent; at; at = at.parent) {
    if (ts.isJsxAttribute(at)) return true;
    if (ts.isJsxElement(at) || ts.isJsxFragment(at)) return false;
  }
  return false;
};

/**
 * Positions where a string literal is wiring rather than copy, or is already
 * covered by the JSX rules above.
 */
const isNotCopyPosition = (node: ts.StringLiteral): boolean => {
  const parent = node.parent;
  if (!parent) return true;
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent))
    return true;
  if (ts.isJsxAttribute(parent) || ts.isJsxExpression(parent)) return true;
  // Compared with, indexed by, or switched on: a value the data holds, not a label.
  if (
    isEquality(parent) ||
    isComparisonOperand(node) ||
    ts.isElementAccessExpression(parent) ||
    ts.isCaseClause(parent)
  )
    return true;
  if (insideJsxAttribute(node)) return true;
  if (ts.isLiteralTypeNode(parent)) return true;
  // An object key, which names a value rather than showing one.
  if (
    (ts.isPropertyAssignment(parent) || ts.isPropertySignature(parent)) &&
    parent.name === node
  )
    return true;
  // The key handed to msg(), checked by the catalogue rules instead.
  if (ts.isCallExpression(parent) && calleeName(parent) === MESSAGE_LOOKUP)
    return true;

  return false;
};

export interface LintResult {
  diagnostics: Diagnostic[];
  /** Every key the source passes to msg(), for the catalogue checks. */
  usedMessageKeys: string[];
}

export const lint = (
  source: string,
  messages: MessageCatalogues,
  locales: string[]
): LintResult => {
  const sourceFile = parseSource(source);
  const diagnostics: Diagnostic[] = [];
  const usedMessageKeys = new Set<string>();

  const report = (node: ts.Node, rule: string, message: string) => {
    diagnostics.push({
      kind: "lint",
      ...positionOf(node, sourceFile),
      rule,
      message,
    });
  };

  walk(sourceFile, (node) => {
    // Only 'gv-sdk' may be imported. esbuild also rejects this, but saying it
    // here gives the model the line number.
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const specifier = node.moduleSpecifier;
      if (
        specifier &&
        ts.isStringLiteral(specifier) &&
        specifier.text !== "gv-sdk"
      ) {
        report(
          node,
          "imports-allowlist",
          `Only 'gv-sdk' can be imported (found '${specifier.text}').`
        );
      }
      return;
    }

    if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        report(
          node,
          "no-dynamic-import",
          "Dynamic import() is not allowed in a block."
        );
      }

      if (calleeName(node) === MESSAGE_LOOKUP) {
        const [first] = node.arguments;
        if (first && ts.isStringLiteral(first)) {
          usedMessageKeys.add(first.text);
        } else if (first) {
          report(
            node,
            "static-message-keys",
            "msg() takes a plain string literal, so the keys a block needs can be checked."
          );
        }
      }
      return;
    }

    // `new Function('...')`
    if (
      ts.isNewExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "Function"
    ) {
      report(node, "no-eval", "The Function constructor is not allowed.");
      return;
    }

    if (
      ts.isJsxAttribute(node) &&
      node.name.getText(sourceFile) === "dangerouslySetInnerHTML"
    ) {
      report(
        node,
        "no-raw-html",
        "dangerouslySetInnerHTML is not allowed. Render text as JSX children."
      );
      return;
    }

    // A visible string that did not come from msg() is a string that cannot be
    // translated. Attributes are left alone: dataKey="month" and variant="h3"
    // are configuration, not copy.
    if (isJsxText(node) && node.text.trim().length > 0) {
      report(
        node,
        "translated-strings",
        `Visible text must come from msg(): found ${JSON.stringify(
          node.text.trim()
        )}.`
      );
      return;
    }

    if (
      ts.isJsxExpression(node) &&
      node.expression &&
      ts.isStringLiteral(node.expression) &&
      node.expression.text.trim().length > 0 &&
      node.parent &&
      !ts.isJsxAttribute(node.parent)
    ) {
      report(
        node,
        "translated-strings",
        `Visible text must come from msg(): found ${JSON.stringify(
          node.expression.text
        )}.`
      );
      return;
    }

    // A block declares the types it expects, so an assertion adds nothing a
    // declaration cannot. It only lets the source claim a value is something it is
    // not, and throw at render when it is not. `as const` makes no such claim.
    if (ts.isAsExpression(node) && !isAsConst(node, sourceFile)) {
      report(
        node,
        "no-type-assertion",
        "A type assertion is not allowed. Narrow the value instead, e.g. " +
          "typeof x === 'string' ? x : ''."
      );
      return;
    }

    // The same rule away from the JSX. A label a block works out from a value in a
    // query result is a word the block chose rather than a word the data holds, and
    // a word the block chose is one a reader cannot read in their own language
    // unless it comes from the catalogue.
    if (
      ts.isStringLiteral(node) &&
      !isNotCopyPosition(node) &&
      looksLikeCopy(node.text)
    ) {
      report(
        node,
        "translated-strings",
        `Text a reader sees must come from msg(): found ${JSON.stringify(
          node.text.trim()
        )}. A label worked out from a value in the data needs a key of its own. ` +
          "A CSS value with a space in it reads the same way from here, so write " +
          "it in the JSX attribute it belongs to, which is not checked."
      );
      return;
    }

    if (ts.isIdentifier(node)) {
      const forbidden = FORBIDDEN_IDENTIFIERS[node.text];
      if (!forbidden) return;
      // Only flag reads of the global, not `foo.fetch` or `{ fetch: … }`.
      const parent = node.parent;
      if (
        parent &&
        ts.isPropertyAccessExpression(parent) &&
        parent.name === node
      )
        return;
      if (parent && ts.isPropertyAssignment(parent) && parent.name === node)
        return;
      if (parent && ts.isBindingElement(parent) && parent.name === node) return;

      report(node, forbidden.rule, forbidden.message);
    }
  });

  diagnostics.push(...catalogueDiagnostics(usedMessageKeys, messages, locales));

  return { diagnostics, usedMessageKeys: [...usedMessageKeys] };
};

/**
 * A key the source uses but a locale does not define renders as the raw key to a
 * reader in that language; a key a catalogue defines but nothing uses is dead
 * weight that later looks like a missing call site.
 */
const catalogueDiagnostics = (
  usedKeys: Set<string>,
  messages: MessageCatalogues,
  locales: string[]
): Diagnostic[] => {
  const diagnostics: Diagnostic[] = [];
  const at = (message: string): Diagnostic => ({
    kind: "message",
    line: null,
    column: null,
    message,
  });

  locales.forEach((locale) => {
    const catalogue = messages[locale];
    if (!catalogue) {
      diagnostics.push(at(`messages has no catalogue for locale '${locale}'.`));
      return;
    }

    const missing = [...usedKeys].filter((key) => !(key in catalogue));
    if (missing.length > 0) {
      diagnostics.push(
        at(`messages['${locale}'] is missing the keys: ${missing.join(", ")}.`)
      );
    }
  });

  const definedKeys = new Set(
    Object.values(messages).flatMap((catalogue) => Object.keys(catalogue))
  );
  const unused = [...definedKeys].filter((key) => !usedKeys.has(key));
  if (unused.length > 0) {
    diagnostics.push(
      at(`messages defines keys the source never uses: ${unused.join(", ")}.`)
    );
  }

  return diagnostics;
};
