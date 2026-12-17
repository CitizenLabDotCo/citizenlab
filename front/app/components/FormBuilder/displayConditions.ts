import { Multiloc } from 'typings';

import { IFlatCustomField, IOptionsType } from 'api/custom_fields/types';

import { getLinearScaleLabel } from 'components/CustomFieldsForm/Fields/LinearScale/utils';

import { conditionsOf, ruleOf, matchOf } from 'utils/formLogic/conditions';
import {
  EXCLUDING_OPERATORS,
  VALUELESS_OPERATORS,
  operatorsFor,
} from 'utils/formLogic/operators';
import { Condition, Rule, Operator } from 'utils/formLogic/types';

// A display condition shows a question or page only for some answers to
// earlier questions. It's stored in the engine's format (see
// back/lib/form_logic/README.md), with option ids.
//
// A rule is `all` or `any` of a list of conditions, each on one question
// ({ field, op, value }; on a matrix, also the `statement` whose answer it
// checks), also when it has a single condition.

export const isNumberQuestion = (field: IFlatCustomField) =>
  field.input_type === 'number';

// The operators the builder offers on the source, in jumps and display
// conditions alike, in its order. Defined once in
// back/lib/form_logic/operators.json (copied to utils/formLogic), which saving
// checks against too.
export const builderOperators = (source: IFlatCustomField): Operator[] =>
  operatorsFor(source.input_type);

export const takesValues = (op: Operator) => !VALUELESS_OPERATORS.includes(op);

// Whether the condition compares a number question's answer with one number.
export const comparesNumber = (op: Operator, source: IFlatCustomField) =>
  isNumberQuestion(source) && takesValues(op);

export const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const isMultipleChoice = (field: IFlatCustomField) =>
  field.input_type === 'multiselect' ||
  field.input_type === 'multiselect_image';

const isScale = (field: IFlatCustomField) =>
  field.input_type === 'linear_scale' ||
  field.input_type === 'rating' ||
  field.input_type === 'sentiment_linear_scale';

export const isMatrix = (field: IFlatCustomField) =>
  field.input_type === 'matrix_linear_scale';

const optionValue = (option: IOptionsType) => option.id;

type DisplayValue = {
  value: string | number;
  option?: IOptionsType;
  // A matrix column's label, shown next to its number.
  scaleLabel?: Multiloc;
};

// The answers a condition on this question can list.
export const sourceValues = (source: IFlatCustomField): DisplayValue[] => {
  if (isScale(source) || isMatrix(source)) {
    return Array.from({ length: source.maximum ?? 0 }, (_, i) => ({
      value: i + 1,
      ...(isMatrix(source) && {
        scaleLabel: getLinearScaleLabel(source, i + 1),
      }),
    }));
  }
  return (source.options ?? []).flatMap((option) => {
    const value = optionValue(option);
    return value ? [{ value, option }] : [];
  });
};

// The questions a display condition of this field can use: enabled questions
// before it that support a condition.
export const displaySources = (
  field: IFlatCustomField,
  fields: IFlatCustomField[]
) => {
  const index = fields.findIndex(({ id }) => id === field.id);
  return fields
    .slice(0, Math.max(index, 0))
    .filter(
      (source) =>
        source.input_type !== 'page' &&
        source.enabled !== false &&
        builderOperators(source).length > 0
    );
};

// The statement a condition on a matrix names, when the matrix has it.
export const conditionStatement = (
  condition: Condition,
  source: IFlatCustomField
) =>
  (source.matrix_statements ?? []).find(({ id }) => id === condition.statement);

export type DisplayConditionError = 'source' | 'answers';

// What is wrong with the field's display condition: a question it uses that
// doesn't come before the field or doesn't support the operator, a matrix
// without one of its statements, or a list of
// answers that is empty. Answers that no longer exist are pruned on every
// change, so they never make a condition invalid.
export const displayConditionError = (
  field: IFlatCustomField,
  fields: IFlatCustomField[]
): DisplayConditionError | undefined => {
  const { display } = field.logic;
  if (!display) return undefined;

  const sources = displaySources(field, fields);
  const errors = conditionsOf(display).map((condition) =>
    conditionError(condition, sources)
  );
  if (errors.includes('source')) return 'source';
  return errors.includes('answers') ? 'answers' : undefined;
};

// What is wrong with one condition of a display rule, given the questions it
// can use.
export const conditionError = (
  condition: Condition,
  sources: IFlatCustomField[]
): DisplayConditionError | undefined => {
  const source = sources.find(({ id }) => id === condition.field);
  if (
    !source ||
    !operatorsFor(source.input_type).includes(condition.op) ||
    (isMatrix(source) && !conditionStatement(condition, source))
  ) {
    return 'source';
  }
  if (!takesValues(condition.op)) return undefined;
  if (isNumberQuestion(source)) {
    return isNumber(condition.value) ? undefined : 'answers';
  }
  return Array.isArray(condition.value) && condition.value.length > 0
    ? undefined
    : 'answers';
};

// The condition without answers its question no longer has; null when it
// can't match anymore. Like the backend's FormLogic::Pruner: "includes all of"
// can't hold once one of its answers is gone, and a list that excludes answers
// and is left empty means any answer.
const pruneCondition = (
  condition: Condition,
  fieldsById: Map<string, IFlatCustomField>
): Condition | null => {
  const source = fieldsById.get(condition.field);
  if (!source || source.input_type === 'page') return null;
  // A deleted statement, or none: conditions on the whole matrix were possible
  // before statements.
  if (isMatrix(source) && !conditionStatement(condition, source)) return null;

  if (!Array.isArray(condition.value)) return condition;
  const known = new Set(sourceValues(source).map(({ value }) => value));
  const values: unknown[] = condition.value;
  const kept = values.filter(
    (value): value is string | number =>
      (typeof value === 'string' || typeof value === 'number') &&
      known.has(value)
  );
  if (kept.length === condition.value.length) return condition;
  if (condition.op === 'contains_all') return null;
  if (kept.length > 0) return { ...condition, value: kept };
  if (!EXCLUDING_OPERATORS.includes(condition.op)) return null;
  const { value: _, ...anyAnswer } = condition;
  return { ...anyAnswer, op: 'present' };
};

// Prunes each condition; the rule goes as a whole when one of its conditions
// can't match anymore, like ReferenceWalker.map_conditions on the backend.
export const pruneRule = (
  rule: Rule,
  fieldsById: Map<string, IFlatCustomField>
): Rule | null => {
  const conditions = conditionsOf(rule);
  const pruned = conditions
    .map((condition) => pruneCondition(condition, fieldsById))
    .filter((condition): condition is Condition => condition !== null);
  if (pruned.length < conditions.length) return null;
  if (pruned.every((condition, i) => condition === conditions[i])) {
    return rule;
  }
  return ruleOf(matchOf(rule), pruned);
};

// What a single choice condition becomes when its question becomes multiple
// choice: "is one of" becomes "includes any of", and "any other answer"
// becomes "includes another answer than", as the builder stores them for
// multiple choice. The answers keep their ids.
const MULTIPLE_CHOICE_OPERATORS: Partial<Record<Operator, Operator>> = {
  one_of: 'contains_any',
  none_of: 'contains_other_than',
};

export const asMultipleChoice = (condition: Condition): Condition => ({
  ...condition,
  op: MULTIPLE_CHOICE_OPERATORS[condition.op] ?? condition.op,
});

// "Is answered" and "is not answered" mean the same for every type, and the
// other conditions on a single choice question keep their meaning on multiple
// choice (asMultipleChoice).
const followSource = (
  rule: Rule,
  oldId: string,
  newQuestion: IFlatCustomField
): Rule =>
  ruleOf(
    matchOf(rule),
    conditionsOf(rule).map((condition) => {
      if (condition.field !== oldId) return condition;
      const followed = { ...condition, field: newQuestion.id };
      if (isMultipleChoice(newQuestion)) return asMultipleChoice(followed);
      return VALUELESS_OPERATORS.includes(condition.op) ? followed : condition;
    })
  );

// Switching a question's type (short <-> long answer, single to multiple
// choice) gives it a new id, because the server can't change a field's type:
// saving deletes the field and creates a new one. Display conditions that use
// it would point to a deleted question, and pruneDisplayConditions would drop
// them. Those that still mean the same for the new type follow the new id
// (followSource); the others are still dropped.
export const followNewDisplaySource = (
  fields: IFlatCustomField[],
  oldId: string,
  newId: string
): IFlatCustomField[] => {
  const newQuestion = fields.find((field) => field.id === newId);
  if (!newQuestion) return fields;
  return fields.map((field) => {
    const { display } = field.logic;
    if (!display) return field;
    return {
      ...field,
      logic: {
        ...field.logic,
        display: followSource(display, oldId, newQuestion),
      },
    };
  });
};

// Drops what display conditions use that is no longer in the form: a
// condition on a deleted question or statement goes, a deleted answer leaves
// its list.
// Returns the same array when nothing changed.
export const pruneDisplayConditions = (
  fields: IFlatCustomField[]
): IFlatCustomField[] => {
  const fieldsById = new Map(fields.map((field) => [field.id, field]));
  const result = fields.map((field) => {
    const { display, ...logic } = field.logic;
    if (!display) return field;

    const pruned = pruneRule(display, fieldsById);
    if (pruned === display) return field;
    return { ...field, logic: pruned ? { ...logic, display: pruned } : logic };
  });
  return result.every((field, i) => field === fields[i]) ? fields : result;
};
