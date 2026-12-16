import { v4 as uuidv4 } from 'uuid';

import type { MoveQuestion } from '../../../app/components/FormBuilder/edit/e2eMoveQuestion';

import { setSurveyFields } from '../native_survey/utils';

type Multiloc = Record<string, string>;

// An option id, a scale value, 'any_other_answer' or 'no_answer'.
type RuleParams = { if: string | number; goto: string };
type FieldParams = Record<string, unknown>;

export type SavedCondition = {
  field: string;
  statement?: string;
  op: string;
  value?: unknown;
};
// A rule: all or any of its conditions, also when it has a single one.
export type SavedRule = { all: SavedCondition[] } | { any: SavedCondition[] };
export type SavedJump = { when: SavedRule; goto: string };
export type SavedLogic = {
  jumps?: SavedJump[];
  next?: string;
  display?: SavedRule;
};

export type CustomFieldResource = {
  id: string;
  type: string;
  attributes: {
    key: string;
    input_type: string;
    title_multiloc: Multiloc;
    logic: SavedLogic;
  };
};

type IncludedResource = {
  id: string;
  type: string;
  attributes: { key?: string; title_multiloc?: Multiloc };
};

export type CustomFieldsResponse = {
  data: CustomFieldResource[];
  included?: IncludedResource[];
};

export type LogicSurvey = {
  projectId: string;
  projectSlug: string;
  phaseId: string;
  fields: CustomFieldsResponse;
};

// A new page or option is created with the id it's given, so jumps can go to
// the page or point at the option.
type PageOptions = { id?: string; nextPageId?: string };

const pageField = ({
  id,
  title,
  key,
  nextPageId,
}: PageOptions & {
  title: string;
  key?: 'page1' | 'form_end';
}): FieldParams => ({
  ...(id ? { id } : {}),
  input_type: 'page',
  logic: nextPageId ? { next: nextPageId } : {},
  required: false,
  enabled: true,
  title_multiloc: { en: title },
  description_multiloc: {},
  ...(key ? { key, code: null } : {}),
  page_layout: 'default',
  page_button_label_multiloc: {},
  page_button_link: '',
  include_in_printed_form: key !== 'form_end',
});

export const firstPage = (options: PageOptions = {}) =>
  pageField({ ...options, title: 'Page one', key: 'page1' });

export const page = (title: string, options: PageOptions = {}) =>
  pageField({ ...options, title });

export const endPage = () =>
  pageField({
    title: 'Thank you for sharing your input!',
    key: 'form_end',
  });

// A question's rules are stored as jumps on its page: see withJumps.
const RULES = 'rulesForPage';

const ruleCondition = (
  field: string,
  rule: RuleParams,
  rules: RuleParams[]
) => {
  if (rule.if === 'no_answer') return { field, op: 'absent' };
  if (rule.if === 'any_other_answer') {
    const explicit = rules
      .map((other) => other.if)
      .filter((value) => value !== 'any_other_answer' && value !== 'no_answer');
    return explicit.length > 0
      ? { field, op: 'none_of', value: explicit }
      : { field, op: 'present' };
  }
  return { field, op: 'one_of', value: [rule.if] };
};

const withJumps = (fields: FieldParams[]): FieldParams[] => {
  const result = fields.map(({ [RULES]: _, ...field }) => field);
  let pageIndex = -1;
  fields.forEach((field, index) => {
    if (field.input_type === 'page') {
      pageIndex = index;
      return;
    }
    const rules = (field[RULES] ?? []) as RuleParams[];
    if (rules.length === 0) return;
    const page = result[pageIndex];
    const logic = page.logic as SavedLogic;
    page.logic = {
      ...logic,
      jumps: [
        ...(logic.jumps ?? []),
        ...rules.map((rule) => ({
          when: { all: [ruleCondition(field.id as string, rule, rules)] },
          goto: rule.goto,
        })),
      ],
    };
  });
  return result;
};

export const selectQuestion = ({
  title,
  options,
  rules = [],
}: {
  title: string;
  options: { id: string; title: string }[];
  rules?: RuleParams[];
}): FieldParams => ({
  id: uuidv4(),
  input_type: 'select',
  logic: {},
  [RULES]: rules,
  required: false,
  enabled: true,
  title_multiloc: { en: title },
  description_multiloc: {},
  options: options.map((option) => ({
    id: option.id,
    title_multiloc: { en: option.title },
    other: false,
  })),
  maximum_select_count: null,
  minimum_select_count: null,
  random_option_ordering: false,
  dropdown_layout: false,
});

export const multiselectQuestion = ({
  title,
  options,
}: {
  title: string;
  options: { id: string; title: string }[];
}): FieldParams => ({
  ...selectQuestion({ title, options }),
  input_type: 'multiselect',
});

const scaleQuestion = (
  inputType: 'linear_scale' | 'rating' | 'sentiment_linear_scale',
  { title, rules = [] }: { title: string; rules?: RuleParams[] }
): FieldParams => ({
  id: uuidv4(),
  input_type: inputType,
  logic: {},
  [RULES]: rules,
  required: false,
  enabled: true,
  title_multiloc: { en: title },
  description_multiloc: {},
  maximum: 5,
});

export const linearScaleQuestion = (params: {
  title: string;
  rules?: RuleParams[];
}) => scaleQuestion('linear_scale', params);

export const ratingQuestion = (params: {
  title: string;
  rules?: RuleParams[];
}) => scaleQuestion('rating', params);

export const sentimentQuestion = (params: {
  title: string;
  rules?: RuleParams[];
}) => ({
  ...scaleQuestion('sentiment_linear_scale', params),
  ask_follow_up: false,
});

export const textQuestion = (title: string): FieldParams => ({
  id: uuidv4(),
  input_type: 'text',
  logic: {},
  required: false,
  enabled: true,
  title_multiloc: { en: title },
  description_multiloc: {},
});

export const numberQuestion = (title: string): FieldParams => ({
  ...textQuestion(title),
  input_type: 'number',
});

export const requiredTextQuestion = (title: string): FieldParams => ({
  ...textQuestion(title),
  required: true,
});

// Shows a question or page only when `source` matches `op` and `value`.
export const shownWhen = (
  field: FieldParams,
  source: FieldParams,
  op: string,
  // A list of answers, or one number for a comparison.
  value?: unknown
): FieldParams => ({
  ...field,
  logic: {
    ...(field.logic as SavedLogic),
    display: {
      all: [
        {
          field: source.id as string,
          op,
          ...(value === undefined ? {} : { value }),
        },
      ],
    },
  },
});

// The id of the option of a select question built with selectQuestion.
export const optionId = (question: FieldParams, title: string) => {
  const options = question.options as {
    id: string;
    title_multiloc: Multiloc;
  }[];
  const option = options.find((option) => option.title_multiloc.en === title);
  if (!option) throw new Error(`No option titled "${title}"`);
  return option.id;
};

// onProjectCreated runs before the fields are saved, so a test can still
// clean up the project when saving them fails.
export const createSurveyWithFields = (
  fields: FieldParams[],
  onProjectCreated: (projectId: string) => void
) =>
  cy
    .createProjectWithNativeSurveyPhase()
    .then(({ projectId, projectSlug, phaseId }) => {
      onProjectCreated(projectId);
      return setSurveyFields(cy, phaseId, withJumps(fields)).then(
        (response) => {
          const body: CustomFieldsResponse = response.body;
          const survey: LogicSurvey = {
            projectId,
            projectSlug,
            phaseId,
            fields: body,
          };
          return survey;
        }
      );
    });

export const fieldByTitle = (fields: CustomFieldsResponse, title: string) => {
  const field = fields.data.find(
    (field) => field.attributes.title_multiloc.en === title
  );
  if (!field) throw new Error(`No field titled "${title}"`);
  return field;
};

export const optionByTitle = (fields: CustomFieldsResponse, title: string) => {
  const option = (fields.included ?? []).find(
    (resource) =>
      resource.type === 'custom_field_option' &&
      resource.attributes.title_multiloc?.en === title
  );
  if (!option) throw new Error(`No option titled "${title}"`);
  return option;
};

export const adminRequest = <T>(options: Partial<Cypress.RequestOptions>) =>
  cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) =>
    cy.requestAs<T>(response.body.jwt, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  );

export const visitSurvey = (survey: LogicSurvey) => {
  cy.visit(`/projects/${survey.projectSlug}/surveys/new/${survey.phaseId}`);
  cy.dataCy('e2e-page-number-1').should('exist');
};

export const visitSurveyBuilder = (survey: LogicSurvey) => {
  cy.visit(
    `/admin/projects/${survey.projectId}/phases/${survey.phaseId}/survey-form/edit`
  );
};

export const pickOption = (title: string) => {
  cy.contains('[data-testid="radio-container"]', title).click();
};

// Ticks or unticks an option of a multiple choice question. The checkbox is
// visually hidden and named after the option.
export const toggleOption = (title: string) => {
  cy.get(`input[type="checkbox"][aria-label="${title}"]`).click({
    force: true,
  });
};

// Picks, or unpicks when picked already, a point of a sentiment question. The
// emoji is hidden from screen readers, so the button is named "3 out of 5".
export const pickSentiment = (value: number) => {
  cy.contains('button', `${value} out of 5`).click();
};

export const goToPreviousPage = () => {
  cy.dataCy('e2e-previous-page').click();
};

// Moves a question to the end of another page of the builder, as a drop
// would. Mouse drags between pages are unreliable in Cypress, so this goes
// through the builder's e2e hook (app/components/FormBuilder/edit/e2eMoveQuestion.ts).
export const moveQuestionToPage = (
  survey: LogicSurvey,
  question: string,
  pageTitle: string
) => {
  const questionId = fieldByTitle(survey.fields, question).id;
  const page = fieldByTitle(survey.fields, pageTitle);
  cy.window()
    .its('__formBuilderMoveQuestion')
    .should('be.a', 'function')
    .then((move) => (move as unknown as MoveQuestion)(questionId, page.id));
  cy.get(`[data-cy="e2e-page-drop-${page.attributes.key || page.id}"]`)
    .find(`[data-rfd-draggable-id="${questionId}"]`)
    .should('exist');
};

export const saveSurveyBuilder = (survey: LogicSurvey) => {
  cy.intercept(
    'PATCH',
    `/web_api/v1/phases/${survey.phaseId}/custom_fields/update_all`
  ).as('saveFields');
  cy.get('form').submit();
  cy.wait('@saveFields').its('response.statusCode').should('eq', 200);
};

// The survey's fields as saved now.
export const savedFields = (survey: LogicSurvey) =>
  adminRequest<CustomFieldsResponse>({
    method: 'GET',
    url: `web_api/v1/phases/${survey.phaseId}/custom_fields`,
  }).then((response) => response.body);
