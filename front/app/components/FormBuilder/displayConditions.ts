import { Multiloc } from 'typings';

import {
  ICustomFieldInputType,
  IFlatCustomField,
  IOptionsType,
} from 'api/custom_fields/types';

import { Condition, Leaf, Operator } from 'utils/formLogic/types';

// A display condition shows a question or page only for some answers to an
// earlier question. It's stored in the engine's format (see
// back/lib/form_logic/README.md), with option ids.
//
// The engine's format is a tree: groups (`all`, `any`, `not`) hold other
// conditions, and the ends of the tree are leaves, each a single condition on
// one question ({ field, op, value }; on a matrix, also the `statement` whose
// answer it checks). The builder only creates a single leaf,
// and saving only accepts that, so a display condition is always one leaf for
// now. The tree handling below (`leaves`, `pruneCondition`) follows the engine
// so it keeps working if groups are supported later; supporting them means
// changing the builder and what saving accepts in the same change.

// Every operator the engine can evaluate for a question type, which is more
// than the builder offers (see DISPLAY_OPERATORS).

// Mirrors InputTypeStrategy#logic_operators on the backend, which checks them;
// the shared parity fixtures keep the two in step.
const SCALE_OPERATORS: Operator[] = [
  'eq',
  'one_of',
  'none_of',
  'gt',
  'gte',
  'lt',
  'lte',
  'present',
  'absent',
];
const MULTIPLE_CHOICE_OPERATORS: Operator[] = [
  'contains_any',
  'contains_all',
  'none_of',
  'contains_other_than',
  'present',
  'absent',
];
const OPERATORS_BY_TYPE: Partial<Record<ICustomFieldInputType, Operator[]>> = {
  select: ['one_of', 'none_of', 'present', 'absent'],
  multiselect: MULTIPLE_CHOICE_OPERATORS,
  multiselect_image: MULTIPLE_CHOICE_OPERATORS,
  linear_scale: SCALE_OPERATORS,
  rating: SCALE_OPERATORS,
  sentiment_linear_scale: SCALE_OPERATORS,
  // A condition on a matrix is on one of its statements, answered on its scale.
  matrix_linear_scale: SCALE_OPERATORS,
  number: ['eq', 'gt', 'gte', 'lt', 'lte', 'present', 'absent'],
  page: [],
  // An unticked checkbox is answered with false.
  checkbox: [],
};

export const logicOperators = (inputType: ICustomFieldInputType) =>
  OPERATORS_BY_TYPE[inputType] ?? ['present', 'absent'];

// The operators the builder offers for a display condition. The engine also
// supports `contains_other_than`, and comparisons on scales, but the builder
// doesn't offer them yet, so saving refuses them too: the builder and what
// saving accepts must always match. To offer one, add it here and to
// FormLogic::Conditions::BUILDER_DISPLAY_OPERATORS on the backend in the same
// change (the shared parity fixture fails until both match).
type DisplayOperator =
  | 'one_of'
  | 'none_of'
  | 'contains_any'
  | 'contains_all'
  | 'present'
  | 'absent';

export const DISPLAY_OPERATORS: DisplayOperator[] = [
  'one_of',
  'none_of',
  'contains_any',
  'contains_all',
  'present',
  'absent',
];

// The comparisons the builder offers only for a number question, in display
// conditions and jumps alike. Scales support them too, but the builder picks
// scale points there instead. Mirrors
// FormLogic::Conditions::BUILDER_NUMBER_OPERATORS (same parity fixture).
export const NUMBER_OPERATORS: Operator[] = ['lt', 'lte', 'gt', 'gte', 'eq'];

export const isNumberQuestion = (field: IFlatCustomField) =>
  field.input_type === 'number';

// The operators of the source's type that the builder offers.
const isDisplayOperator = (op: Operator) =>
  DISPLAY_OPERATORS.some((displayOperator) => displayOperator === op);

export const displayOperators = (source: IFlatCustomField): Operator[] =>
  isNumberQuestion(source)
    ? [...NUMBER_OPERATORS, 'present', 'absent']
    : logicOperators(source.input_type).filter(isDisplayOperator);

// Whether the condition compares a number question's answer with one number.
export const comparesNumber = (op: Operator, source: IFlatCustomField) =>
  isNumberQuestion(source) && NUMBER_OPERATORS.includes(op);

export const takesValues = (op: Operator) =>
  op !== 'present' && op !== 'absent';

export const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const isMultipleChoice = (field: IFlatCustomField) =>
  field.input_type === 'multiselect' ||
  field.input_type === 'multiselect_image';

export const isScale = (field: IFlatCustomField) =>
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

const scaleLabel = (field: IFlatCustomField, value: number) =>
  field[`linear_scale_label_${value}_multiloc`] as Multiloc | undefined;

// The answers a condition on this question can list.
export const sourceValues = (source: IFlatCustomField): DisplayValue[] => {
  if (isScale(source) || isMatrix(source)) {
    return Array.from({ length: source.maximum ?? 0 }, (_, i) => ({
      value: i + 1,
      ...(isMatrix(source) && { scaleLabel: scaleLabel(source, i + 1) }),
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
        displayOperators(source).length > 0
    );
};

// A single condition, not a group.
export const isLeaf = (condition: Condition | undefined): condition is Leaf =>
  !!condition && 'field' in condition;

// The single conditions in a condition: just itself for a leaf.
const leaves = (condition: Condition): Leaf[] => {
  if ('all' in condition) return condition.all.flatMap(leaves);
  if ('any' in condition) return condition.any.flatMap(leaves);
  if ('not' in condition) return leaves(condition.not);
  return [condition];
};

// The statement a condition on a matrix names, when the matrix has it.
export const leafStatement = (leaf: Leaf, source: IFlatCustomField) =>
  (source.matrix_statements ?? []).find(({ id }) => id === leaf.statement);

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
  const conditionLeaves = leaves(display);
  const sourceError = conditionLeaves.some((leaf) => {
    const source = sources.find(({ id }) => id === leaf.field);
    return (
      !source ||
      !logicOperators(source.input_type).includes(leaf.op) ||
      (isMatrix(source) && !leafStatement(leaf, source))
    );
  });
  if (sourceError) return 'source';

  const answersMissing = conditionLeaves.some((leaf) => {
    if (!takesValues(leaf.op)) return false;
    const source = sources.find(({ id }) => id === leaf.field);
    if (source && isNumberQuestion(source)) return !isNumber(leaf.value);
    return !Array.isArray(leaf.value) || leaf.value.length === 0;
  });
  return answersMissing ? 'answers' : undefined;
};

const EXCLUDING_OPERATORS: Operator[] = ['none_of', 'contains_other_than'];

// The leaf without answers its question no longer has; null when it can't
// match anymore. Like the backend's FormLogic::Pruner: "includes all of" can't
// hold once one of its answers is gone, and a list that excludes answers and is
// left empty means any answer.
const pruneLeaf = (
  leaf: Leaf,
  fieldsById: Map<string, IFlatCustomField>
): Leaf | null => {
  const source = fieldsById.get(leaf.field);
  if (!source || source.input_type === 'page') return null;
  // A deleted statement, or none: conditions on the whole matrix were possible
  // before statements.
  if (isMatrix(source) && !leafStatement(leaf, source)) return null;

  const known = new Set(sourceValues(source).map(({ value }) => value));
  if (!Array.isArray(leaf.value)) {
    const scaleValue =
      (isScale(source) || isMatrix(source)) && leaf.value !== undefined;
    return scaleValue && !known.has(leaf.value as number) ? null : leaf;
  }
  const values: unknown[] = leaf.value;
  const kept = values.filter(
    (value): value is string | number =>
      (typeof value === 'string' || typeof value === 'number') &&
      known.has(value)
  );
  if (kept.length === leaf.value.length) return leaf;
  if (leaf.op === 'contains_all') return null;
  if (kept.length > 0) return { ...leaf, value: kept };
  if (!EXCLUDING_OPERATORS.includes(leaf.op)) return null;
  const { value: _, ...anyAnswer } = leaf;
  return { ...anyAnswer, op: 'present' };
};

// Prunes each leaf; a group loses all of itself when one of its leaves can't
// match anymore, like ReferenceWalker.map_leaves on the backend.
export const pruneCondition = (
  condition: Condition,
  fieldsById: Map<string, IFlatCustomField>
): Condition | null => {
  if ('all' in condition || 'any' in condition) {
    const group = 'all' in condition ? 'all' : 'any';
    const parts = 'all' in condition ? condition.all : condition.any;
    const pruned = parts
      .map((part) => pruneCondition(part, fieldsById))
      .filter((part): part is Condition => part !== null);
    if (pruned.length < parts.length) return null;
    if (pruned.every((part, i) => part === parts[i])) return condition;
    return group === 'all' ? { all: pruned } : { any: pruned };
  }
  if ('not' in condition) {
    const pruned = pruneCondition(condition.not, fieldsById);
    if (pruned === null) return null;
    return pruned === condition.not ? condition : { not: pruned };
  }
  return pruneLeaf(condition, fieldsById);
};

// "Is answered" and "is not answered" mean the same for every type.
const SAME_FOR_EVERY_TYPE: Operator[] = ['present', 'absent'];

const followSource = (
  condition: Condition,
  oldId: string,
  newId: string
): Condition => {
  if ('all' in condition) {
    return { all: condition.all.map((c) => followSource(c, oldId, newId)) };
  }
  if ('any' in condition) {
    return { any: condition.any.map((c) => followSource(c, oldId, newId)) };
  }
  if ('not' in condition) {
    return { not: followSource(condition.not, oldId, newId) };
  }
  return condition.field === oldId && SAME_FOR_EVERY_TYPE.includes(condition.op)
    ? { ...condition, field: newId }
    : condition;
};

// Switching a question's type (short <-> long answer, single <-> multiple
// choice) gives it a new id, because the server can't change a field's type:
// saving deletes the field and creates a new one. Display conditions that use
// it would point to a deleted question, and pruneDisplayConditions would drop
// them. Those on "is answered" or "is not answered" still mean the same for
// the new type, so they follow the new id; the others are still dropped.
export const followNewDisplaySource = (
  fields: IFlatCustomField[],
  oldId: string,
  newId: string
): IFlatCustomField[] =>
  fields.map((field) => {
    const { display } = field.logic;
    if (!display) return field;
    return {
      ...field,
      logic: { ...field.logic, display: followSource(display, oldId, newId) },
    };
  });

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

    const pruned = pruneCondition(display, fieldsById);
    if (pruned === display) return field;
    return { ...field, logic: pruned ? { ...logic, display: pruned } : logic };
  });
  return result.every((field, i) => field === fields[i]) ? fields : result;
};
