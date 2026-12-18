import React from 'react';

import reactStringReplace from 'react-string-replace';

import ReferenceLink from './ReferenceLink';

export const refRegex =
  /\[?([0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12})\]?/g;

export const refRegexWithInitialEmptySpace =
  /\s\[?([0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12})\]?(,)?/g;

export const removeRefs = (input: string) => {
  return input.replace(refRegexWithInitialEmptySpace, '');
};

export const escapeHtml = (input: string) =>
  input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// The LLM answers in markdown. Report text widgets store HTML, so we convert
// the subset the LLM uses (bold, italic, headings, lists) and escape the rest.
const inlineMarkdownToHtml = (escaped: string) =>
  escaped
    // The optional group is lazy (`??`) so a one-character span closes at its
    // own marker instead of running on to the next one on the line.
    .replace(/\*\*(\S(?:.*?\S)??)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|\W)__(\S(?:.*?\S)??)__(?!\w)/g, '$1<strong>$2</strong>')
    .replace(/\*([^\s*](?:.*?[^\s*])??)\*/g, '<em>$1</em>')
    .replace(/(^|\W)_([^\s_](?:.*?[^\s_])??)_(?!\w)/g, '$1<em>$2</em>');

// Width of the leading whitespace, with a tab counting as four spaces.
const getIndent = (rawLine: string) =>
  rawLine
    .slice(0, rawLine.length - rawLine.trimStart().length)
    .replace(/\t/g, '    ').length;

export const markdownToHtml = (input: string) => {
  const lines = escapeHtml(removeRefs(input)).split(/\r\n|\n|\r/);
  const html: string[] = [];
  // Open lists, outermost first. The last <li> of each list stays open until
  // the next item, so a deeper list can nest inside it.
  const openLists: { type: 'ul' | 'ol'; indent: number }[] = [];

  const closeInnermostList = () => {
    const list = openLists.pop();
    if (list) html.push(`</li></${list.type}>`);
  };

  const closeAllLists = () => {
    while (openLists.length > 0) closeInnermostList();
  };

  lines.forEach((rawLine) => {
    const line = rawLine.trim();
    // Blank lines between items don't end a list: the next paragraph,
    // heading or different list type closes it.
    if (!line) return;

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    // Only 1-2 digits count as a list number, so a sentence starting with a
    // year ("2023. Residents...") stays a paragraph.
    const listItem = line.match(/^([-*+]|\d{1,2}[.)])\s+(.*)$/);

    if (heading) {
      closeAllLists();
      // The report text editor only supports h2 and h3, so every heading
      // level is mapped to h3.
      html.push(`<h3>${inlineMarkdownToHtml(heading[2])}</h3>`);
    } else if (listItem) {
      const type = /\d/.test(listItem[1]) ? 'ol' : 'ul';
      const indent = getIndent(rawLine);
      const text = inlineMarkdownToHtml(listItem[2]);

      // Leave the lists that are nested deeper than this item.
      while ((openLists.at(-1)?.indent ?? -1) > indent) {
        closeInnermostList();
      }

      const current = openLists.at(-1);
      if (current?.indent === indent && current.type === type) {
        html.push(`</li><li>${text}`);
      } else {
        // Same level but another list type replaces the list. A deeper
        // item nests inside the open <li> of its parent.
        if (current?.indent === indent) closeInnermostList();
        html.push(`<${type}><li>${text}`);
        openLists.push({ type, indent });
      }
    } else if (openLists.length > 0 && getIndent(rawLine) > openLists[0].indent) {
      // An indented line under a list item continues that item. It is joined
      // with a space, not a <br>, because the editor would turn a line break
      // inside an item into a new item and shift the numbering.
      html.push(` ${inlineMarkdownToHtml(line)}`);
    } else {
      closeAllLists();
      html.push(`<p>${inlineMarkdownToHtml(line)}</p>`);
    }
  });
  closeAllLists();

  return html.join('');
};

export const deleteTrailingIncompleteIDs = (str: string | null) => {
  if (!str) return str;
  return str.replace(/\[?[0-9a-f-]{0,35}$/, '');
};

export const replaceIdRefsWithLinks = ({
  insight,
  analysisId,
  projectId,
  phaseId,
  selectedInputId,
}: {
  insight: string | null;
  analysisId: string;
  projectId: string;
  phaseId?: string | null;
  selectedInputId?: string;
}) => {
  if (!insight) return null;
  return reactStringReplace(insight, refRegex, (match, i) => (
    <ReferenceLink
      match={match}
      key={i}
      analysisId={analysisId}
      projectId={projectId}
      phaseId={phaseId || ''}
      selectedInputId={selectedInputId || ''}
    />
  ));
};
