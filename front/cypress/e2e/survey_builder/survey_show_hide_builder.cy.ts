import { v4 as uuidv4 } from 'uuid';

import {
  adminRequest,
  createSurveyWithFields,
  CustomFieldsResponse,
  endPage,
  fieldByTitle,
  firstPage,
  LogicSurvey,
  multiselectQuestion,
  optionByTitle,
  page,
  pickOption,
  pickSentiment,
  selectQuestion,
  sentimentQuestion,
  shownWhen,
  textQuestion,
  toggleOption,
  visitSurvey,
  visitSurveyBuilder,
} from './logicUtils';

// Page 1: Colour and "Why red?", optionally shown only when Colour is
// answered. Page 2: "More".
const surveyFields = (withCondition: boolean) => {
  const colour = selectQuestion({
    title: 'Colour',
    options: [
      { id: uuidv4(), title: 'Red' },
      { id: uuidv4(), title: 'Blue' },
    ],
  });
  const whyRed = textQuestion('Why red?');
  return [
    firstPage(),
    colour,
    withCondition ? shownWhen(whyRed, colour, 'present') : whyRed,
    page('Second page'),
    textQuestion('More'),
    endPage(),
  ];
};

const row = (title: string) => cy.contains('[data-cy="e2e-field-row"]', title);

const openLogic = (title: string) => {
  row(title).click();
  cy.dataCy('e2e-form-builder-logic-tab').click();
};

const save = (survey: LogicSurvey) => {
  cy.intercept(
    'PATCH',
    `/web_api/v1/phases/${survey.phaseId}/custom_fields/update_all`
  ).as('saveFields');
  cy.get('form').submit();
  cy.wait('@saveFields').its('response.statusCode').should('eq', 200);
};

// null when there is no condition: a `then` that returns undefined would
// yield the response instead.
const savedDisplay = (survey: LogicSurvey, title: string) =>
  adminRequest<CustomFieldsResponse>({
    method: 'GET',
    url: `web_api/v1/phases/${survey.phaseId}/custom_fields`,
  }).then(
    (response) =>
      fieldByTitle(response.body, title).attributes.logic.display ?? null
  );

describe('Survey builder: show/hide conditions', () => {
  let projectId: string | undefined;

  beforeEach(() => {
    projectId = undefined;
    cy.setAdminLoginCookie();
  });

  afterEach(() => {
    if (projectId) cy.apiRemoveProject(projectId);
  });

  const create = (withCondition = false) =>
    createSurveyWithFields(surveyFields(withCondition), (id) => {
      projectId = id;
    });

  it("sets a question's condition, and the survey follows it", () => {
    create().then((survey) => {
      const colour = fieldByTitle(survey.fields, 'Colour');
      visitSurveyBuilder(survey);

      openLogic('Why red?');
      cy.dataCy('e2e-display-condition')
        .should('contain', 'Show this question when')
        .and('contain', 'Everyone sees this question.');
      row('Why red?')
        .find('[data-cy="e2e-conditional-badge"]')
        .should('not.exist');

      cy.dataCy('e2e-add-display-condition').click();
      cy.dataCy('e2e-display-condition-question').select(colour.id);
      cy.dataCy('e2e-display-condition-operator').select('one_of');
      // The first answer is picked for the new operator.
      cy.dataCy('e2e-display-condition').should('contain', 'Red');
      row('Why red?')
        .find('[data-cy="e2e-conditional-badge"]')
        .should('contain', 'Shown for some answers');

      save(survey);
      savedDisplay(survey, 'Why red?').should('deep.equal', {
        field: colour.id,
        op: 'one_of',
        value: [optionByTitle(survey.fields, 'Red').id],
      });

      visitSurvey(survey);
      cy.contains('Why red?').should('not.exist');
      pickOption('Red');
      cy.contains('Why red?').should('exist');
      pickOption('Blue');
      cy.contains('Why red?').should('not.exist');
    });
  });

  it("sets a page's condition, and the survey skips the page", () => {
    create().then((survey) => {
      const colour = fieldByTitle(survey.fields, 'Colour');
      visitSurveyBuilder(survey);

      openLogic('Second page');
      cy.dataCy('e2e-display-condition')
        .should('contain', 'Show this page when')
        .and('contain', 'Everyone sees this page.');
      cy.dataCy('e2e-add-display-condition').click();
      cy.dataCy('e2e-display-condition-question').select(colour.id);
      cy.dataCy('e2e-display-condition-operator').select('none_of');

      save(survey);
      savedDisplay(survey, 'Second page').should('deep.equal', {
        field: colour.id,
        op: 'none_of',
        value: [optionByTitle(survey.fields, 'Red').id],
      });

      // "Is answered, but not with Red": Red ends the survey on page 1.
      visitSurvey(survey);
      pickOption('Red');
      cy.dataCy('e2e-submit-form').should('exist');
      pickOption('Blue');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.dataCy('e2e-page-number-2').should('exist');
      cy.contains('More').should('exist');
    });
  });

  it('sets a condition on a multiple choice question, and the survey follows it', () => {
    const toppings = multiselectQuestion({
      title: 'Toppings',
      options: [
        { id: uuidv4(), title: 'Cheese' },
        { id: uuidv4(), title: 'Olives' },
        { id: uuidv4(), title: 'Basil' },
      ],
    });
    createSurveyWithFields(
      [
        firstPage(),
        toppings,
        textQuestion('Anything else?'),
        page('Second page'),
        textQuestion('More'),
        endPage(),
      ],
      (id) => {
        projectId = id;
      }
    ).then((survey) => {
      const toppingsField = fieldByTitle(survey.fields, 'Toppings');
      const anythingElse = fieldByTitle(survey.fields, 'Anything else?');
      visitSurveyBuilder(survey);

      openLogic('Anything else?');
      cy.dataCy('e2e-add-display-condition').click();
      cy.dataCy('e2e-display-condition-question').select(toppingsField.id);
      cy.dataCy('e2e-display-condition-operator')
        .find('option[value="none_of"]')
        .should('have.text', 'is answered, but includes none of');
      cy.dataCy('e2e-display-condition-operator').select('none_of');
      cy.dataCy('e2e-display-condition').should('contain', 'Cheese');
      cy.get(`#display-condition-answers-${anythingElse.id}`).type(
        'Olives{enter}'
      );
      cy.dataCy('e2e-display-condition').should('contain', 'Olives');

      save(survey);
      savedDisplay(survey, 'Anything else?').should('deep.equal', {
        field: toppingsField.id,
        op: 'none_of',
        value: [
          optionByTitle(survey.fields, 'Cheese').id,
          optionByTitle(survey.fields, 'Olives').id,
        ],
      });

      visitSurvey(survey);
      cy.contains('Anything else?').should('not.exist');
      toggleOption('Basil');
      cy.contains('Anything else?').should('exist');
      toggleOption('Olives');
      cy.contains('Anything else?').should('not.exist');
    });
  });

  it('sets a condition on a sentiment question, and the survey follows it', () => {
    createSurveyWithFields(
      [
        firstPage(),
        sentimentQuestion({ title: 'How was your visit?' }),
        textQuestion('What went wrong?'),
        page('Second page'),
        textQuestion('More'),
        endPage(),
      ],
      (id) => {
        projectId = id;
      }
    ).then((survey) => {
      const visit = fieldByTitle(survey.fields, 'How was your visit?');
      const wentWrong = fieldByTitle(survey.fields, 'What went wrong?');
      visitSurveyBuilder(survey);

      openLogic('What went wrong?');
      cy.dataCy('e2e-add-display-condition').click();
      cy.dataCy('e2e-display-condition-question').select(visit.id);
      cy.dataCy('e2e-display-condition-operator').select('one_of');
      cy.get(`#display-condition-answers-${wentWrong.id}`).type('2{enter}');

      save(survey);
      savedDisplay(survey, 'What went wrong?').should('deep.equal', {
        field: visit.id,
        op: 'one_of',
        value: [1, 2],
      });

      visitSurvey(survey);
      cy.contains('What went wrong?').should('not.exist');
      pickSentiment(2);
      cy.contains('What went wrong?').should('exist');
      pickSentiment(4);
      cy.contains('What went wrong?').should('not.exist');
      pickSentiment(1);
      cy.contains('What went wrong?').should('exist');
    });
  });

  it('removes a condition', () => {
    create(true).then((survey) => {
      visitSurveyBuilder(survey);

      row('Why red?').find('[data-cy="e2e-conditional-badge"]').should('exist');
      openLogic('Why red?');
      cy.dataCy('e2e-remove-display-condition').click();
      cy.dataCy('e2e-display-condition').should(
        'contain',
        'Everyone sees this question.'
      );
      row('Why red?')
        .find('[data-cy="e2e-conditional-badge"]')
        .should('not.exist');

      save(survey);
      savedDisplay(survey, 'Why red?').should('equal', null);

      visitSurvey(survey);
      cy.contains('Why red?').should('exist');
    });
  });
});
