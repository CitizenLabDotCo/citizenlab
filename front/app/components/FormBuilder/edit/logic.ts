import { IFlatCustomField, LogicType } from 'api/custom_fields/types';

import {
  asMultipleChoice,
  pruneDisplayConditions,
  ruleInForm,
} from 'components/FormBuilder/displayConditions';

import {
  conditionsOf,
  ruleOf,
  matchOf,
  singleCondition,
  usesOnly,
} from 'utils/formLogic/conditions';
import { Condition, Jump, PageTarget } from 'utils/formLogic/types';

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

const pageJumps = (page: IFlatCustomField): Jump[] =>
  Array.isArray(page.logic.jumps) ? page.logic.jumps : [];

// The question and answer a jump is a rule for, or undefined when the builder
// can't show it as one: it shows a jump with a single condition. Jumps on a
// matrix statement only exist in the logic modal, which shows them as they
// are.
const parseRule = (
  jump: Jump
): { question: string; answer: RuleAnswer } | undefined => {
  const condition = singleCondition(jump.when);
  if (!condition || condition.statement !== undefined) return undefined;
  const { field: question, op, value } = condition;

  switch (op) {
    // An option id, or a scale value.
    case 'one_of':
    case 'contains_any':
      return Array.isArray(value) &&
        value.length === 1 &&
        (typeof value[0] === 'string' || Number.isInteger(value[0]))
        ? { question, answer: value[0] as RuleAnswer }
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

// Whether any condition of the jump is on this question.
export const usesQuestion = (jump: Jump, questionId: string) =>
  conditionsOf(jump.when).some(({ field }) => field === questionId);

const endPageId = (fields: IFlatCustomField[]) =>
  fields.find((field) => isPage(field) && field.key === 'form_end')?.id;

// A target as the builder shows it: a page id.
export const shownTarget = (
  fields: IFlatCustomField[],
  target: PageTarget | null | undefined
) => (target === END ? endPageId(fields) ?? END : target ?? undefined);

export const storedTarget = (fields: IFlatCustomField[], target: string) =>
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
  return { field, op: multiple ? 'contains_any' : 'one_of', value: [answer] };
};

// Without the advanced_survey_logic feature, a page's rules are checked
// farthest target first, as the survey form always did. Jumps the builder
// can't show as rules keep their place before them. With the feature, the
// admin orders the rules, so the builder keeps the order it gets.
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

export const sortJumpsFarthestFirst = (
  fields: IFlatCustomField[]
): IFlatCustomField[] =>
  fields.map((field) => {
    const jumps = pageJumps(field);
    return isPage(field) && jumps.length > 1
      ? { ...field, logic: withJumps(field.logic, sortJumps(fields, jumps)) }
      : field;
  });

const withJumps = (logic: LogicType, jumps: Jump[]): LogicType => {
  const { jumps: _, ...rest } = logic;
  return jumps.length > 0 ? { ...rest, jumps } : rest;
};

const usesQuestionsOffPage = (
  fields: IFlatCustomField[],
  pageId: string,
  jump: Jump
) => {
  const questionIds = new Set(
    conditionsOf(jump.when).map(({ field }) => field)
  );
  return [...questionIds].some((id) => pageOf(fields, id)?.id !== pageId);
};

// Drops the pages' jumps that use a question, statement or answer that is no
// longer in the form, or a question on another page, as saving does
// (FormLogic::Pruner). Run after tidyLogic, which moves the jumps of a moved
// question with it: what is left on another page are jumps on several
// questions that are no longer all on their page.
// Returns the same array when nothing changed.
export const pruneJumps = (fields: IFlatCustomField[]): IFlatCustomField[] => {
  const fieldsById = new Map(fields.map((field) => [field.id, field]));
  const result = fields.map((field) => {
    const jumps = pageJumps(field);
    if (!isPage(field) || jumps.length === 0) return field;

    const kept = jumps.filter(
      (jump) =>
        !usesQuestionsOffPage(fields, field.id, jump) &&
        ruleInForm(jump.when, fieldsById)
    );
    if (kept.length === jumps.length) return field;
    return { ...field, logic: withJumps(field.logic, kept) };
  });
  return result.every((field, i) => field === fields[i]) ? fields : result;
};

// Replaces the question's rules. They are stored on the question's page,
// where its first rule was, or after the page's other jumps.
export const setQuestionRules = (
  fields: IFlatCustomField[],
  questionId: string,
  rules: QuestionRule[]
): IFlatCustomField[] => {
  const question = fields.find((field) => field.id === questionId);
  const page = pageOf(fields, questionId);
  if (!question || !page) return fields;

  const newJumps: Jump[] = rules.map((rule) => ({
    when: { all: [ruleCondition(question, rule.if, rules)] },
    goto: storedTarget(fields, rule.goto),
  }));

  return fields.map((field) => {
    if (!isPage(field)) return field;
    const jumps = pageJumps(field);
    const kept = jumps.filter((jump) => !isRuleOf(jump, questionId));
    const added = field.id === page.id ? newJumps : [];
    if (added.length === 0 && kept.length === jumps.length) return field;
    const first = jumps.findIndex((jump) => isRuleOf(jump, questionId));
    const at = first === -1 ? kept.length : first;
    return {
      ...field,
      logic: withJumps(field.logic, [
        ...kept.slice(0, at),
        ...added,
        ...kept.slice(at),
      ]),
    };
  });
};

// A type switch gives the question a new id. Its jumps follow it, in their
// place. A question that becomes multiple choice keeps them only with advanced
// logic, which a new multiple choice question needs for jumps (supportsJumps).
export const followNewQuestionId = (
  fields: IFlatCustomField[],
  oldId: string,
  newId: string,
  { advancedLogic }: { advancedLogic: boolean }
): IFlatCustomField[] => {
  const question = fields.find((field) => field.id === newId);
  const multiple =
    !!question && MULTIPLE_CHOICE_TYPES.includes(question.input_type);
  const dropped = !question || (multiple && !advancedLogic);

  const follow = (condition: Condition): Condition => {
    if (condition.field !== oldId) return condition;
    const followed = { ...condition, field: newId };
    return multiple ? asMultipleChoice(followed) : followed;
  };

  return fields.map((field) => {
    const jumps = pageJumps(field);
    if (!isPage(field) || !jumps.some((jump) => usesQuestion(jump, oldId))) {
      return field;
    }
    const followed = jumps.flatMap((jump): Jump[] => {
      if (!usesQuestion(jump, oldId)) return [jump];
      if (dropped) return [];
      const conditions = conditionsOf(jump.when).map(follow);
      return [{ ...jump, when: ruleOf(matchOf(jump.when), conditions) }];
    });
    return { ...field, logic: withJumps(field.logic, followed) };
  });
};

// Moves the question's jumps to its page, after the page's own, in the order
// they had. Number and multiple choice rules, and rules on several conditions,
// can overlap, so their order decides which one wins.
const moveJumpsInOrder = (
  fields: IFlatCustomField[],
  questionId: string,
  page: IFlatCustomField
): IFlatCustomField[] => {
  const moved = fields
    .filter((field) => isPage(field) && field.id !== page.id)
    .flatMap((field) =>
      pageJumps(field).filter((jump) => usesOnly(jump.when, questionId))
    );
  return fields.map((field) => {
    if (!isPage(field)) return field;
    if (field.id === page.id) {
      return {
        ...field,
        logic: withJumps(field.logic, [...pageJumps(field), ...moved]),
      };
    }
    const jumps = pageJumps(field);
    const kept = jumps.filter((jump) => !usesOnly(jump.when, questionId));
    return kept.length === jumps.length
      ? field
      : { ...field, logic: withJumps(field.logic, kept) };
  });
};

// Moves the rules of questions that were moved to another page to that page.
export const tidyLogic = (fields: IFlatCustomField[]): IFlatCustomField[] =>
  fields
    .filter((field) => !isPage(field))
    .reduce((result, question) => {
      const page = pageOf(result, question.id);
      if (!page) return result;
      const misplacedJumps = result
        .filter((field) => isPage(field) && field.id !== page.id)
        .flatMap(pageJumps)
        .filter((jump) => usesOnly(jump.when, question.id));
      if (
        ['number', 'matrix_linear_scale', ...MULTIPLE_CHOICE_TYPES].includes(
          question.input_type
        ) ||
        misplacedJumps.some((jump) => !singleCondition(jump.when))
      ) {
        return misplacedJumps.length > 0
          ? moveJumpsInOrder(result, question.id, page)
          : result;
      }
      const misplaced = result.some(
        (field) =>
          isPage(field) &&
          field.id !== page.id &&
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

// After every change: moves a moved question's jumps to its new page, then
// drops what the logic uses that is no longer in the form.
export const pruneLogic = (fields: IFlatCustomField[]) =>
  pruneJumps(pruneDisplayConditions(tidyLogic(fields)));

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

// The conditions of every jump and display rule in the form.
const allConditions = (fields: IFlatCustomField[]): Condition[] =>
  fields.flatMap((field) => [
    ...pageJumps(field).flatMap((jump) => conditionsOf(jump.when)),
    ...(field.logic.display ? conditionsOf(field.logic.display) : []),
  ]);

// The questions whose deletion deletes rules: those with a display rule of
// their own, and those that rules use.
export const questionIdsInLogic = (fields: IFlatCustomField[]) =>
  new Set([
    ...fields.filter((field) => field.logic.display).map(({ id }) => id),
    ...allConditions(fields).map(({ field }) => field),
  ]);

// Whether rules use the answer option of the question.
export const optionInLogic = (
  fields: IFlatCustomField[],
  questionId: string,
  optionId: string
) =>
  allConditions(fields).some(
    ({ field, value }) =>
      field === questionId && Array.isArray(value) && value.includes(optionId)
  );

// Whether rules use an answer of the scale question above this maximum.
export const scaleValueAboveInLogic = (
  fields: IFlatCustomField[],
  questionId: string,
  maximum: number
) =>
  allConditions(fields).some(
    ({ field, value }) =>
      field === questionId &&
      Array.isArray(value) &&
      value.some((answer) => typeof answer === 'number' && answer > maximum)
  );

// Whether rules use the statement of the matrix question.
export const statementInLogic = (
  fields: IFlatCustomField[],
  questionId: string,
  statementId: string
) =>
  allConditions(fields).some(
    ({ field, statement }) => field === questionId && statement === statementId
  );

// Whether the page has jumps, which move with its questions when it's deleted.
export const hasPageJumps = (page: IFlatCustomField) =>
  pageJumps(page).length > 0;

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

// The page's jumps go to the page that gets its questions, after its own.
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
          logic: withJumps(field.logic, [...pageJumps(field), ...jumps]),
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
