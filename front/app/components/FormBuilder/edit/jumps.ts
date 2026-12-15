import { IFlatCustomField } from 'api/custom_fields/types';

import { supportsJumps } from 'components/FormBuilder/components/FormBuilderSettings/LogicSettings/supportsJumps';
import {
  NUMBER_OPERATORS,
  isLeaf,
  isMatrix,
  isMultipleChoice,
  isNumber,
  isNumberQuestion,
  isScale,
  sourceValues,
  takesValues,
} from 'components/FormBuilder/displayConditions';

import { usesOnly } from 'utils/formLogic/conditions';
import { Answers, Jump, Leaf, Operator } from 'utils/formLogic/types';
import { matches } from 'utils/formLogic/walkSurvey';

import { pageOf, shownTarget, storedTarget } from './logic';

// A page's jumps as the logic modal shows them: an ordered list of rules,
// each one condition on a question of the page and a target page. The first
// rule that matches wins. The operators are those saving accepts for a jump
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
  usesOnly(jump.when, questionId);

// Numbers that tell whether two number conditions can both match: if any
// number matches both, so does one of these. The answers matching a
// comparison run from or to its value, so two of them share either a value,
// the middle between their values, or a number beyond both.
const numbersToTry = (conditions: Leaf[]): number[] => {
  const values = conditions.map(({ value }) => value).filter(isNumber);
  if (values.length === 0) return [0];
  const min = Math.min(...values);
  const max = Math.max(...values);
  return [...values, (min + max) / 2, min - 1, max + 1];
};

// What a respondent can answer to a question, enough to find two conditions
// that both match: no answer, each answer, and for multiple choice each pair.
const possibleAnswers = (
  source: IFlatCustomField,
  conditions: Leaf[]
): unknown[] => {
  if (isNumberQuestion(source)) return [undefined, ...numbersToTry(conditions)];
  const values = sourceValues(source).map(({ value }) => value);
  if (!isMultipleChoice(source)) return [undefined, ...values];
  const pairs = values.flatMap((a, i) =>
    values.slice(i + 1).map((b) => [a, b])
  );
  return [[], ...values.map((value) => [value]), ...pairs];
};

// Whether one respondent can match both conditions. Conditions on different
// questions, or different statements of a matrix, always can.
const overlap = (fields: IFlatCustomField[], a: Leaf, b: Leaf) => {
  if (a.field !== b.field || a.statement !== b.statement) return true;
  const source = fields.find((field) => field.id === a.field);
  if (!source) return false;
  const { statement } = a;
  return possibleAnswers(source, [a, b]).some((answer) => {
    const answers: Answers = {
      [a.field]: statement === undefined ? answer : { [statement]: answer },
    };
    return matches(a, answers) && matches(b, answers);
  });
};

// For each rule, the earlier rules that also match some respondents it
// matches and send them elsewhere: those run first for them.
export const jumpConflicts = (
  fields: IFlatCustomField[],
  jumps: Jump[]
): number[][] =>
  jumps.map((jump, index) => {
    const { when } = jump;
    if (!isLeaf(when)) return [];
    return jumps
      .slice(0, index)
      .flatMap((earlier, earlierIndex) =>
        isLeaf(earlier.when) &&
        earlier.goto !== jump.goto &&
        overlap(fields, earlier.when, when)
          ? [earlierIndex]
          : []
      );
  });

export type JumpError = 'target' | 'answers';

// What is wrong with a jump the modal can show: a target that isn't after the
// page, or an operator that needs answers without any.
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
  const { when } = jump;
  if (isLeaf(when) && takesValues(when.op) && leafValues(when).length === 0) {
    return 'answers';
  }
  return undefined;
};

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
