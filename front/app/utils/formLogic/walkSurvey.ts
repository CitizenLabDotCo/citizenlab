import {
  Answers,
  Condition,
  FieldLogic,
  FormField,
  Jump,
  Leaf,
  PageTarget,
  Walk,
} from './types';

export const END = 'end';

type Scalar = string | number | boolean;

const isPresent = (value: unknown) =>
  !(
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0) ||
    (typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).length === 0)
  );

// Ids come from the backend, but never read inherited properties such as `constructor`.
const own = <T>(record: Record<string, T>, key: string): T | undefined =>
  Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;

const isNumber = (value: unknown): value is number => typeof value === 'number';

const isScalar = (value: unknown): value is Scalar =>
  typeof value === 'string' || isNumber(value) || typeof value === 'boolean';

const isScalarList = (value: unknown): value is Scalar[] =>
  Array.isArray(value) && value.every(isScalar);

const isPresentScalar = (value: unknown): value is Scalar =>
  isScalar(value) && isPresent(value);

const compare = (op: string, value: number, expected: number) => {
  switch (op) {
    case 'gt':
      return value > expected;
    case 'gte':
      return value >= expected;
    case 'lt':
      return value < expected;
    default:
      return value <= expected;
  }
};

const leafMatches = (op: string, value: unknown, expected: unknown) => {
  switch (op) {
    case 'present':
      return isPresent(value);
    case 'absent':
      return !isPresent(value);
    case 'eq':
      return isScalar(expected) && isScalar(value) && value === expected;
    case 'one_of':
      return (
        isScalarList(expected) &&
        isPresentScalar(value) &&
        expected.includes(value)
      );
    case 'none_of':
      if (!isScalarList(expected)) return false;
      if (Array.isArray(value)) {
        return (
          isPresent(value) &&
          isScalarList(value) &&
          !value.some((v) => expected.includes(v))
        );
      }
      return isPresentScalar(value) && !expected.includes(value);
    case 'contains_any':
      return (
        isScalarList(expected) &&
        Array.isArray(value) &&
        value.some((v) => isScalar(v) && expected.includes(v))
      );
    case 'contains_all':
      return (
        isScalarList(expected) &&
        Array.isArray(value) &&
        expected.every((e) => value.includes(e))
      );
    case 'contains_other_than':
      return (
        isScalarList(expected) &&
        Array.isArray(value) &&
        value.some((v) => isScalar(v) && !expected.includes(v))
      );
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte':
      return (
        isNumber(value) && isNumber(expected) && compare(op, value, expected)
      );
    default:
      throw new Error(`Unknown operator ${op}`);
  }
};

export const matches = (condition: Condition, answers: Answers): boolean => {
  if ('all' in condition) {
    return condition.all.every((c) => matches(c, answers));
  }
  if ('any' in condition) {
    return condition.any.some((c) => matches(c, answers));
  }
  if ('not' in condition) return !matches(condition.not, answers);
  return leafMatches(
    condition.op,
    answerOf(condition, answers),
    condition.value
  );
};

const answerOf = (leaf: Leaf, answers: Answers) => {
  const answer = own(answers, leaf.field);
  if (leaf.statement === undefined) return answer;

  return isRecord(answer) ? own(answer, leaf.statement) : undefined;
};

const matrixAnswer = (question: FormField, answer: unknown) => {
  if (!isRecord(answer)) return answer;

  const ids = new Map(
    (question.matrix_statements ?? []).map((s) => [s.key, s.id])
  );
  return Object.fromEntries(
    Object.entries(answer).map(([key, value]) => [ids.get(key) ?? key, value])
  );
};

// A page as walked: its enabled questions, the jumps that can match, resolved targets, and
// its display condition when it applies.
interface WalkPage {
  id: string;
  questionIds: string[];
  jumps: Jump[];
  next: PageTarget | null;
  display?: Condition;
}

type Target = PageTarget | null | undefined;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const logicOf = (field: FormField | undefined): FieldLogic =>
  field && isRecord(field.logic) ? field.logic : {};

// Walks the form for one respondent's answers, with the semantics of
// back/lib/form_logic/survey_walker.rb, which runs the same fixtures.
class SurveyWalker {
  private questions: Map<string, FormField>;
  private userPage?: FormField;
  private endPage?: FormField;
  private formPageIndex: Map<string, number>;
  private pages: WalkPage[];
  private pageIndex: Map<string, number>;

  constructor(fields: FormField[]) {
    const enabled = fields.filter((field) => field.enabled !== false);
    const isPage = (field: FormField) => field.input_type === 'page';
    const formPages = enabled.filter(isPage);

    this.questions = new Map(
      enabled.filter((field) => !isPage(field)).map((f) => [f.id, f])
    );
    this.userPage = formPages.find((page) => page.key === 'user_page');
    this.endPage = formPages.find((page) => page.key === 'form_end');
    this.formPageIndex = new Map(formPages.map((page, i) => [page.id, i]));
    this.pages = this.buildPages(enabled);
    this.pageIndex = new Map(this.pages.map((page, i) => [page.id, i]));
  }

  walk(answers: Answers): Walk {
    const walk: Walk = {
      path: [],
      visibleIds: [],
      requiredIds: [],
      answers: {},
    };
    const seen: Answers = {};
    // Jumps only go forward, so the walk visits the pages in order, once.
    let nextPage = 0;

    for (let index = 0; index < this.pages.length; index++) {
      const page = this.pages[index];
      if (index < nextPage) continue; // jumped over
      // A hidden page is skipped with its questions, and its jumps don't count.
      if (!this.displayed(page.display, seen)) continue;

      walk.path.push(page.id);
      page.questionIds.forEach((id) =>
        this.visitQuestion(id, answers, walk, seen)
      );
      const next = this.nextIndex(page, index, seen);
      if (next === null) break;
      nextPage = next;
    }

    return walk;
  }

  private buildPages(fields: FormField[]) {
    const pages: WalkPage[] = [];
    fields.forEach((field) => {
      if (field.input_type === 'page') {
        const display = logicOf(field).display;
        pages.push({
          id: field.id,
          questionIds: [],
          jumps: this.pageJumps(field),
          next: this.pageNext(field),
          display: this.applies(display) ? display : undefined,
        });
      } else if (pages.length > 0) {
        pages[pages.length - 1].questionIds.push(field.id);
      }
    });
    return pages;
  }

  private pageJumps(page: FormField): Jump[] {
    const jumps: unknown = logicOf(page).jumps;
    if (!Array.isArray(jumps)) return [];

    return jumps.flatMap((jump: unknown) =>
      isRecord(jump) && this.knownQuestions(jump.when)
        ? [
            {
              when: jump.when as Condition,
              goto: this.jumpTarget(page, jump.goto as Target) as PageTarget,
            },
          ]
        : []
    );
  }

  private pageNext(page: FormField): PageTarget | null {
    return this.jumpTarget(page, logicOf(page).next);
  }

  // No target means the next page.
  private jumpTarget(page: FormField, target: Target): PageTarget | null {
    return target === undefined || target === null
      ? null
      : this.resolveTarget(page, target) ?? null;
  }

  // A condition on a question that is disabled or not in the form is left out.
  private applies(condition: unknown) {
    return (
      condition !== undefined &&
      condition !== null &&
      this.knownQuestions(condition)
    );
  }

  private knownQuestions(condition: unknown): boolean {
    if (!isRecord(condition)) return false;

    for (const group of ['all', 'any']) {
      if (group in condition) {
        const parts = condition[group];
        return (
          Array.isArray(parts) &&
          parts.every((part) => this.knownQuestions(part))
        );
      }
    }
    if ('not' in condition) return this.knownQuestions(condition.not);

    return (
      typeof condition.field === 'string' && this.questions.has(condition.field)
    );
  }

  private resolveTarget(page: FormField, target: Target): Target {
    if (target === END) {
      return (this.userPage ?? this.endPage)?.id ?? target;
    }
    if (
      this.userPage &&
      ((target ?? null) === (this.endPage?.id ?? null) ||
        this.endsWalk(page, target))
    ) {
      return this.userPage.id;
    }
    return target;
  }

  // A jump without a target goes to the next page, so only a target that is not a later
  // page of the form ends the walk.
  private endsWalk(page: FormField, target: Target) {
    if (target === undefined || target === null) return false;

    const index = this.formPageIndex.get(target);
    const pageIndex = this.formPageIndex.get(page.id);
    return index === undefined || pageIndex === undefined || index <= pageIndex;
  }

  private displayed(condition: unknown, seen: Answers) {
    return !this.applies(condition) || matches(condition as Condition, seen);
  }

  private visitQuestion(
    id: string,
    answers: Answers,
    walk: Walk,
    seen: Answers
  ) {
    const question = this.questions.get(id);
    const logic = logicOf(question);
    if (!this.displayed(logic.display, seen)) return;

    walk.visibleIds.push(id);
    if (Object.prototype.hasOwnProperty.call(answers, id)) {
      walk.answers[id] = answers[id];
      seen[id] = this.conditionAnswer(question, answers[id]);
    }
    if (
      question?.required === true ||
      (this.applies(logic.required_if) &&
        matches(logic.required_if as Condition, seen))
    ) {
      walk.requiredIds.push(id);
    }
  }

  // An answer as the conditions see it: option keys become option ids, and the statement keys
  // of a matrix answer statement ids.
  private conditionAnswer(question: FormField | undefined, answer: unknown) {
    if (question?.input_type === 'matrix_linear_scale') {
      return matrixAnswer(question, answer);
    }
    const options = question?.options ?? [];
    if (options.length === 0) return answer;

    const ids = new Map<unknown, unknown>(
      options.map((option) => [option.key, option.id])
    );
    const toId = (value: unknown) => (ids.has(value) ? ids.get(value) : value);
    if (Array.isArray(answer)) return answer.map(toId);
    if (typeof answer === 'string') return toId(answer);
    return answer;
  }

  private nextIndex(page: WalkPage, index: number, seen: Answers) {
    const jump = page.jumps.find((j) => matches(j.when, seen));
    const target: Target = jump ? jump.goto : page.next;
    if (target === END) return null;

    const targetIndex =
      target === null ? index + 1 : this.pageIndex.get(target);
    if (
      targetIndex === undefined ||
      targetIndex <= index ||
      targetIndex >= this.pages.length
    ) {
      return null;
    }
    return targetIndex;
  }
}

// fields: the form's fields in form order, each with its own logic.
export const walkSurvey = (fields: FormField[], answers: Answers): Walk =>
  new SurveyWalker(fields).walk(answers);
