import { IFlatCustomField, LogicType } from 'api/custom_fields/types';

import { Condition, Jump, Leaf, PageTarget } from 'utils/formLogic/types';

// The builder shows a page's jumps as rules of the questions they depend on:
// "if <answer> go to <page>". A rule's target is a page id; the end of the
// survey is shown as the end page.

export const ANY_OTHER_ANSWER = 'any_other_answer';
export const NO_ANSWER = 'no_answer';

// An option id, a scale value, ANY_OTHER_ANSWER or NO_ANSWER.
export type RuleAnswer = string | number;

export type QuestionRule = { if: RuleAnswer; goto: string };

const END: PageTarget = 'end';

const MULTIPLE_CHOICE_TYPES = ['multiselect', 'multiselect_image'];

const isPage = (field: IFlatCustomField) => field.input_type === 'page';

const isLeaf = (condition: Condition): condition is Leaf =>
  typeof condition === 'object' &&
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  condition !== null &&
  'op' in condition &&
  typeof condition.field === 'string';

const pageJumps = (page: IFlatCustomField): Jump[] =>
  Array.isArray(page.logic.jumps) ? page.logic.jumps : [];

// The question and answer a jump is a rule for, or undefined when the builder
// can't show it as one.
const parseRule = (
  jump: Jump
): { question: string; answer: RuleAnswer } | undefined => {
  const when = jump.when;
  if (!isLeaf(when)) return undefined;
  const { field: question, op, value } = when;

  switch (op) {
    case 'one_of':
    case 'contains_any':
      return Array.isArray(value) &&
        value.length === 1 &&
        typeof value[0] === 'string'
        ? { question, answer: value[0] }
        : undefined;
    case 'eq':
      return Number.isInteger(value)
        ? { question, answer: value as number }
        : undefined;
    case 'none_of':
    case 'contains_other_than':
      return Array.isArray(value)
        ? { question, answer: ANY_OTHER_ANSWER }
        : undefined;
    case 'present':
      return { question, answer: ANY_OTHER_ANSWER };
    case 'absent':
      return { question, answer: NO_ANSWER };
    default:
      return undefined;
  }
};

const isRuleOf = (jump: Jump, questionId: string) =>
  parseRule(jump)?.question === questionId;

const endPageId = (fields: IFlatCustomField[]) =>
  fields.find((field) => isPage(field) && field.key === 'form_end')?.id;

// A target as the builder shows it: a page id.
export const shownTarget = (
  fields: IFlatCustomField[],
  target: PageTarget | null | undefined
) => (target === END ? endPageId(fields) ?? END : target ?? undefined);

const storedTarget = (fields: IFlatCustomField[], target: string) =>
  target === endPageId(fields) ? END : target;

// The page a field is on: the last page before it, or the field itself.
export const pageOf = (fields: IFlatCustomField[], fieldId: string) => {
  let page: IFlatCustomField | undefined;
  for (const field of fields) {
    if (isPage(field)) page = field;
    if (field.id === fieldId) return page;
  }
  return undefined;
};

// Every question's rules, read in one pass over the pages. Fields are never
// changed in place, so the result is kept for as long as the list is in use.
const rulesCache = new WeakMap<
  IFlatCustomField[],
  Map<string, QuestionRule[]>
>();

const rulesByQuestion = (fields: IFlatCustomField[]) => {
  const cached = rulesCache.get(fields);
  if (cached) return cached;

  const end = endPageId(fields) ?? END;
  const result = new Map<string, QuestionRule[]>();
  fields.filter(isPage).forEach((page) => {
    pageJumps(page).forEach((jump) => {
      const rule = parseRule(jump);
      const goto = jump.goto === END ? end : jump.goto;
      if (!rule || !goto) return;
      const rules = result.get(rule.question) ?? [];
      // The first jump of an answer is the one that matches.
      if (!rules.some((other) => other.if === rule.answer)) {
        rules.push({ if: rule.answer, goto });
      }
      result.set(rule.question, rules);
    });
  });
  rulesCache.set(fields, result);
  return result;
};

export const questionRules = (
  fields: IFlatCustomField[],
  questionId: string
): QuestionRule[] => rulesByQuestion(fields).get(questionId) ?? [];

const ruleCondition = (
  question: IFlatCustomField,
  answer: RuleAnswer,
  rules: QuestionRule[]
): Condition => {
  const field = question.id;
  const multiple = MULTIPLE_CHOICE_TYPES.includes(question.input_type);

  if (answer === NO_ANSWER) return { field, op: 'absent' };
  if (answer === ANY_OTHER_ANSWER) {
    const optionIds = (question.options ?? []).map((option) => option.id);
    const explicit = rules
      .map((rule) => rule.if)
      .filter((value) =>
        typeof value === 'number'
          ? Number.isInteger(value)
          : optionIds.includes(value)
      );
    if (explicit.length === 0) return { field, op: 'present' };
    return {
      field,
      op: multiple ? 'contains_other_than' : 'none_of',
      value: explicit,
    };
  }
  if (typeof answer === 'number') return { field, op: 'eq', value: answer };
  return { field, op: multiple ? 'contains_any' : 'one_of', value: [answer] };
};

// Rules are checked farthest target first, as the survey form always did.
// Jumps the builder can't show as rules keep their place before them.
const sortJumps = (fields: IFlatCustomField[], jumps: Jump[]) => {
  const pageIds = fields.filter(isPage).map((page) => page.id);
  const distance = (jump: Jump) =>
    jump.goto === END ? pageIds.length : pageIds.indexOf(jump.goto);
  const rules = jumps.filter((jump) => parseRule(jump));
  return [
    ...jumps.filter((jump) => !parseRule(jump)),
    ...rules.sort((a, b) => distance(b) - distance(a)),
  ];
};

const withJumps = (logic: LogicType, jumps: Jump[]): LogicType => {
  const { jumps: _, ...rest } = logic;
  return jumps.length > 0 ? { ...rest, jumps } : rest;
};

// Replaces the question's rules. They are stored on the question's page.
export const setQuestionRules = (
  fields: IFlatCustomField[],
  questionId: string,
  rules: QuestionRule[]
): IFlatCustomField[] => {
  const question = fields.find((field) => field.id === questionId);
  const page = pageOf(fields, questionId);
  if (!question || !page) return fields;

  const newJumps: Jump[] = rules.map((rule) => ({
    when: ruleCondition(question, rule.if, rules),
    goto: storedTarget(fields, rule.goto),
  }));

  return fields.map((field) => {
    if (!isPage(field)) return field;
    const jumps = pageJumps(field);
    const kept = jumps.filter((jump) => !isRuleOf(jump, questionId));
    const added = field.id === page.id ? newJumps : [];
    if (added.length === 0 && kept.length === jumps.length) return field;
    return {
      ...field,
      logic: withJumps(field.logic, sortJumps(fields, [...kept, ...added])),
    };
  });
};

// A type switch gives the question a new id. Its rules follow it, rebuilt for
// its new type, unless it became multiple choice: a new multiple choice
// question can't have rules.
export const followNewQuestionId = (
  before: IFlatCustomField[],
  after: IFlatCustomField[],
  oldId: string,
  newId: string
): IFlatCustomField[] => {
  const rules = questionRules(before, oldId);
  if (rules.length === 0) return after;

  const cleared = after.map((field) => {
    if (!isPage(field)) return field;
    const jumps = pageJumps(field);
    const kept = jumps.filter((jump) => !isRuleOf(jump, oldId));
    return kept.length === jumps.length
      ? field
      : { ...field, logic: withJumps(field.logic, kept) };
  });
  const question = cleared.find((field) => field.id === newId);
  return question && !MULTIPLE_CHOICE_TYPES.includes(question.input_type)
    ? setQuestionRules(cleared, newId, rules)
    : cleared;
};

// Moves the rules of questions that were moved to another page to that page.
export const tidyLogic = (fields: IFlatCustomField[]): IFlatCustomField[] =>
  fields
    .filter((field) => !isPage(field))
    .reduce((result, question) => {
      const page = pageOf(result, question.id);
      const misplaced = result.some(
        (field) =>
          isPage(field) &&
          field.id !== page?.id &&
          pageJumps(field).some((jump) => isRuleOf(jump, question.id))
      );
      return misplaced
        ? setQuestionRules(
            result,
            question.id,
            questionRules(result, question.id)
          )
        : result;
    }, fields);

export const pageNext = (fields: IFlatCustomField[], page: IFlatCustomField) =>
  shownTarget(fields, page.logic.next);

export const withPageNext = (
  fields: IFlatCustomField[],
  page: IFlatCustomField,
  target: string | undefined
): LogicType => {
  const { next: _, ...rest } = page.logic;
  return target ? { ...rest, next: storedTarget(fields, target) } : rest;
};

// Jumps and the next page that go to the page.
export const hasLogicTargeting = (
  fields: IFlatCustomField[],
  page: IFlatCustomField
) =>
  fields.some(
    (field) =>
      isPage(field) &&
      (field.logic.next === page.id ||
        pageJumps(field).some((jump) => jump.goto === page.id))
  );

export const removeLogicTargeting = (
  fields: IFlatCustomField[],
  page: IFlatCustomField
): IFlatCustomField[] =>
  fields.map((field) => {
    if (!isPage(field) || !hasLogicTargeting([field], page)) return field;
    const jumps = pageJumps(field).filter((jump) => jump.goto !== page.id);
    const { next, ...rest } = withJumps(field.logic, jumps);
    return { ...field, logic: next === page.id ? rest : { ...rest, next } };
  });

// The page's jumps go to the page that gets its questions.
export const moveJumps = (
  fields: IFlatCustomField[],
  from: IFlatCustomField,
  toId: string
): IFlatCustomField[] => {
  const jumps = pageJumps(from);
  if (jumps.length === 0) return fields;
  return fields.map((field) =>
    field.id === toId
      ? {
          ...field,
          logic: withJumps(
            field.logic,
            sortJumps(fields, [...pageJumps(field), ...jumps])
          ),
        }
      : field
  );
};

// Whether a rule's target comes after the field it's on.
export const isTargetAfter = (
  fields: IFlatCustomField[],
  sourceId: string,
  target: string | undefined
) => {
  if (!target || target === END) return true;
  const targetIndex = fields.findIndex((field) => field.id === target);
  const sourceIndex = fields.findIndex((field) => field.id === sourceId);
  return targetIndex > sourceIndex;
};
