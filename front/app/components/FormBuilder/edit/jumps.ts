import { IFlatCustomField } from 'api/custom_fields/types';

import { supportsJumps } from 'components/FormBuilder/components/FormBuilderSettings/LogicSettings/supportsJumps';
import {
  NUMBER_OPERATORS,
  isMatrix,
  isMultipleChoice,
  isNumber,
  isNumberQuestion,
  isScale,
  sourceValues,
  takesValues,
} from 'components/FormBuilder/displayConditions';

import { isLeaf, leaves } from 'utils/formLogic/conditions';
import {
  Answers,
  Condition,
  Jump,
  Leaf,
  Operator,
} from 'utils/formLogic/types';
import { matches } from 'utils/formLogic/walkSurvey';

import { pageOf, shownTarget, storedTarget } from './logic';

// A page's jumps as the logic modal shows them: an ordered list of rules,
// each one condition, or all or any of several, on questions of the page, and
// a target page. The first rule that matches wins. The operators are those saving accepts for a jump
// (IdeaCustomFields::UpdateAllService::BUILDER_OPERATORS).

const isPage = (field: IFlatCustomField) => field.input_type === 'page';

export const jumpsOf = (page: IFlatCustomField): Jump[] =>
  Array.isArray(page.logic.jumps) ? page.logic.jumps : [];

export const setJumps = (
  fields: IFlatCustomField[],
  pageId: string,
  jumps: Jump[]
): IFlatCustomField[] =>
  fields.map((field) => {
    if (field.id !== pageId) return field;
    const { jumps: _, ...rest } = field.logic;
    return { ...field, logic: jumps.length > 0 ? { ...rest, jumps } : rest };
  });

// Moves a rule, or anything kept per rule, to another place in the list.
export const moveJump = <T>(items: T[], from: number, to: number): T[] => {
  const result = [...items];
  const [moved] = result.splice(from, 1);
  result.splice(to, 0, moved);
  return result;
};

// The questions on the page, in form order.
export const pageQuestions = (fields: IFlatCustomField[], pageId: string) =>
  fields.filter(
    (field) =>
      !isPage(field) &&
      field.enabled !== false &&
      pageOf(fields, field.id)?.id === pageId
  );

// The questions on the page a jump can use.
export const jumpSources = (fields: IFlatCustomField[], pageId: string) =>
  pageQuestions(fields, pageId).filter((field) =>
    // The logic modal only exists with advanced logic.
    supportsJumps(field, fields, { advancedLogic: true })
  );

export const jumpOperators = (source: IFlatCustomField): Operator[] => {
  const answered: Operator[] = source.required
    ? ['present']
    : ['present', 'absent'];
  if (isMultipleChoice(source)) {
    return ['contains_any', 'contains_other_than', ...answered];
  }
  // A required matrix needs every statement answered.
  if (isScale(source) || isMatrix(source)) {
    return ['eq', 'none_of', ...answered];
  }
  // Number rules can overlap; the first matching rule wins, and an "is
  // answered" rule after them covers any other answer.
  if (isNumberQuestion(source)) return [...NUMBER_OPERATORS, ...answered];
  return ['one_of', 'none_of', ...answered];
};

// Operators that take a list of answers rather than one.
export const takesSeveralValues = (op: Operator) =>
  op === 'none_of' || op === 'contains_other_than';

// The condition for a question and operator, with the first answer when the
// operator needs answers, so it is complete right away. A comparison on a
// number question starts without a number: there is no sensible default. A
// condition on a matrix is on the given statement, or its first.
export const leafFor = (
  source: IFlatCustomField,
  op: Operator,
  statement?: string
): Leaf => {
  const leaf: Leaf = { field: source.id, op };
  if (isMatrix(source)) {
    leaf.statement = statement ?? source.matrix_statements?.at(0)?.id;
  }
  if (!takesValues(op) || isNumberQuestion(source)) return leaf;

  const first = sourceValues(source).at(0)?.value;
  if (first === undefined) return { ...leaf, value: [] };
  return { ...leaf, value: op === 'eq' ? first : [first] };
};

// The answers of a condition, as a list.
export const leafValues = (leaf: Leaf): (string | number)[] => {
  const values: unknown[] = Array.isArray(leaf.value)
    ? leaf.value
    : [leaf.value];
  return values.filter(
    (value): value is string | number =>
      typeof value === 'string' || typeof value === 'number'
  );
};

// Operators that compare the answer with a single value rather than a list.
const SINGLE_VALUE_OPERATORS: Operator[] = ['eq', 'gt', 'gte', 'lt', 'lte'];

export const withValues = (leaf: Leaf, values: (string | number)[]): Leaf =>
  SINGLE_VALUE_OPERATORS.includes(leaf.op)
    ? { ...leaf, value: values.at(0) }
    : { ...leaf, value: values };

// The pages a jump from the page can go to: the pages after it, the end page
// last.
export const jumpTargets = (fields: IFlatCustomField[], pageId: string) => {
  const index = fields.findIndex((field) => field.id === pageId);
  return fields.slice(index + 1).filter(isPage);
};

// The page a new rule goes to: the page after the next one, so that it does
// something, or the end.
const defaultTarget = (fields: IFlatCustomField[], pageId: string) => {
  const targets = jumpTargets(fields, pageId);
  return (targets.at(1) ?? targets.at(0))?.id;
};

// A new rule on the first question that can have one, with its first operator
// and answer; undefined when no question on the page can have one.
// A new rule uses the preferred question when it can carry a jump, otherwise
// the page's first question that can.
export const newJump = (
  fields: IFlatCustomField[],
  pageId: string,
  preferredQuestionId?: string
): Jump | undefined => {
  const sources = jumpSources(fields, pageId);
  const source =
    sources.find(({ id }) => id === preferredQuestionId) ?? sources.at(0);
  const target = defaultTarget(fields, pageId);
  if (!source || !target) return undefined;
  return {
    when: leafFor(source, jumpOperators(source)[0]),
    goto: storedTarget(fields, target),
  };
};

export const jumpTarget = (fields: IFlatCustomField[], jump: Jump) =>
  shownTarget(fields, jump.goto);

export const usesQuestion = (jump: Jump, questionId: string) =>
  leaves(jump.when).some(({ field }) => field === questionId);

// Numbers that tell whether number conditions can all match: if any number
// matches them all, so does one of these. The answers matching a comparison
// run from or to its value, so the numbers matching them all include a
// value, the middle between two neighbouring values, or a number beyond all.
const numbersToTry = (conditions: Leaf[]): number[] => {
  const values = [
    ...new Set(conditions.map(({ value }) => value).filter(isNumber)),
  ].sort((a, b) => a - b);
  if (values.length === 0) return [0];
  const middles = values.slice(1).map((value, i) => (values[i] + value) / 2);
  return [...values, ...middles, values[0] - 1, values[values.length - 1] + 1];
};

// Above this many answers to combine, a multiple choice question is assumed
// to match: trying every combination would take too long.
const MAX_COMBINED_ANSWERS = 10;

const combinations = <T>(items: T[]): T[][] =>
  items.reduce<T[][]>(
    (result, item) => [...result, ...result.map((some) => [...some, item])],
    [[]]
  );

// What a respondent can answer to a question, enough to find out whether some
// answer matches all the conditions: no answer and each answer, and for
// multiple choice each combination of the answers the conditions name, with
// or without one they don't name. Undefined when there are too many.
const possibleAnswers = (
  source: IFlatCustomField,
  conditions: Leaf[]
): unknown[] | undefined => {
  if (isNumberQuestion(source)) return [undefined, ...numbersToTry(conditions)];
  const values = sourceValues(source).map(({ value }) => value);
  if (!isMultipleChoice(source)) return [undefined, ...values];
  const named = values.filter((value) =>
    conditions.some((condition) => leafValues(condition).includes(value))
  );
  const other = values.find((value) => !named.includes(value));
  const pool = other === undefined ? named : [...named, other];
  return pool.length > MAX_COMBINED_ANSWERS ? undefined : combinations(pool);
};

// Whether one respondent can match all the conditions. Conditions on
// different questions, or different statements of a matrix, don't affect
// each other.
const canAllMatch = (fields: IFlatCustomField[], conditions: Leaf[]) => {
  const byQuestion = new Map<string, Leaf[]>();
  conditions.forEach((condition) => {
    const key = `${condition.field}:${condition.statement ?? ''}`;
    byQuestion.set(key, [...(byQuestion.get(key) ?? []), condition]);
  });
  return [...byQuestion.values()].every((group) => {
    const { field, statement } = group[0];
    const source = fields.find(({ id }) => id === field);
    if (!source) return false;
    const answers = possibleAnswers(source, group);
    if (!answers) return true;
    return answers.some((answer) => {
      const answered: Answers = {
        [field]: statement === undefined ? answer : { [statement]: answer },
      };
      return group.every((condition) => matches(condition, answered));
    });
  });
};

// The ways a condition can match, each a list of conditions that must all
// match: one for a single condition or "all", one per condition for "any".
const alternatives = (condition: Condition): Leaf[][] => {
  if ('all' in condition) return [condition.all.filter(isLeaf)];
  if ('any' in condition) return condition.any.filter(isLeaf).map((c) => [c]);
  return isLeaf(condition) ? [[condition]] : [];
};

// For each rule, the earlier rules that also match some respondents it
// matches and send them elsewhere: those run first for them.
export const jumpConflicts = (
  fields: IFlatCustomField[],
  jumps: Jump[]
): number[][] =>
  jumps.map((jump, index) => {
    const ways = alternatives(jump.when);
    return jumps
      .slice(0, index)
      .flatMap((earlier, earlierIndex) =>
        earlier.goto !== jump.goto &&
        alternatives(earlier.when).some((earlierWay) =>
          ways.some((way) => canAllMatch(fields, [...earlierWay, ...way]))
        )
          ? [earlierIndex]
          : []
      );
  });

export type JumpError = 'target' | 'answers';

// What is wrong with a jump the modal can show: a target that isn't after the
// page, or a condition whose operator needs answers without any.
export const jumpError = (
  fields: IFlatCustomField[],
  pageId: string,
  jump: Jump
): JumpError | undefined => {
  const target = jumpTarget(fields, jump);
  const after =
    target === 'end' ||
    jumpTargets(fields, pageId).some((page) => page.id === target);
  if (!after) {
    return 'target';
  }
  return leaves(jump.when).some(lacksAnswers) ? 'answers' : undefined;
};

// Whether the condition's operator needs answers and it has none.
export const lacksAnswers = (leaf: Leaf) =>
  takesValues(leaf.op) && leafValues(leaf).length === 0;

// Whether the page or question has logic to show: for a page its rules, a
// page to go to or its condition; for a question the rules that use it or its
// condition.
export const hasLogic = (
  fields: IFlatCustomField[],
  field: IFlatCustomField
) => {
  if (field.logic.display) return true;
  if (isPage(field)) return jumpsOf(field).length > 0 || !!field.logic.next;
  const page = pageOf(fields, field.id);
  return !!page && jumpsOf(page).some((jump) => usesQuestion(jump, field.id));
};

// Whether an earlier rule of the page wins for some answers of a later one.
export const hasJumpConflict = (
  fields: IFlatCustomField[],
  page: IFlatCustomField
) => jumpConflicts(fields, jumpsOf(page)).some((earlier) => earlier.length > 0);
