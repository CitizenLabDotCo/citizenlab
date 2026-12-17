import type { Interception } from 'cypress/types/net-stubbing';
import { v4 as uuidv4 } from 'uuid';

import { addJumpRule, jumpRule, openLogicModalFor } from './logicModal';
import {
  createSurveyWithFields,
  endPage,
  fieldByTitle,
  firstPage,
  goToPreviousPage,
  optionByTitle,
  page,
  pickOption,
  requiredTextQuestion,
  selectQuestion,
  textQuestion,
  visitSurvey,
  visitSurveyBuilder,
} from './logicUtils';

const submitSurvey = () => {
  cy.clickInputFormPageButton('e2e-submit-form');
  cy.dataCy('e2e-after-submission').should('exist');
};

// Every page saves the response, so only the last save is the submission.
// Call after intercepting PATCH **/ideas/* as updateIdea, and submitting.
const submittedIdea = () =>
  cy.get<Interception[]>('@updateIdea.all').then((interceptions) => {
    const idea = interceptions[interceptions.length - 1].request.body.idea;
    expect(idea.publication_status).to.equal('published');
    return idea as Record<string, unknown>;
  });

describe('Survey Builder - Logic and Advanced Features', () => {
  let projectId: string | undefined;
  const onProjectCreated = (id: string) => {
    projectId = id;
  };

  beforeEach(() => {
    projectId = undefined;
    cy.setAdminLoginCookie();
  });

  afterEach(() => {
    if (projectId) {
      cy.apiRemoveProject(projectId);
    }
  });

  it('sends the respondent to the page their answer leads to', () => {
    const toEnd = uuidv4();
    const toPage3 = uuidv4();
    const page3 = uuidv4();

    createSurveyWithFields(
      [
        firstPage(),
        textQuestion('Question on page one'),
        selectQuestion({
          title: 'Where to?',
          options: [
            { id: toEnd, title: 'To the end' },
            { id: toPage3, title: 'To page three' },
          ],
          rules: [
            { if: toEnd, goto: 'end' },
            { if: toPage3, goto: page3 },
          ],
        }),
        page('Page two'),
        textQuestion('Question on page two'),
        page('Page three', { id: page3 }),
        textQuestion('Question on page three'),
        endPage(),
      ],
      onProjectCreated
    ).then((survey) => {
      visitSurvey(survey);
      pickOption('To the end');
      cy.dataCy('e2e-next-page').should('not.exist');
      submitSurvey();
      cy.dataCy('e2e-page-number-4').should('exist');

      visitSurvey(survey);
      pickOption('To page three');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.dataCy('e2e-page-number-3').should('exist');
      cy.contains('Page three').should('exist');
      submitSurvey();
      cy.dataCy('e2e-page-number-4').should('exist');
    });
  });

  it('creates survey with logic and the user can navigate back and forth without previous logic options changing the order of pages', () => {
    const toPage4 = uuidv4();
    const toPage2 = uuidv4();
    const toEnd = uuidv4();
    const toPage3 = uuidv4();
    const page2 = uuidv4();
    const page3 = uuidv4();
    const page4 = uuidv4();

    createSurveyWithFields(
      [
        firstPage(),
        textQuestion('Question on page one'),
        selectQuestion({
          title: 'First choice',
          options: [
            { id: toPage4, title: 'To page four' },
            { id: toPage2, title: 'To page two' },
          ],
          rules: [
            { if: toPage4, goto: page4 },
            { if: toPage2, goto: page2 },
          ],
        }),
        page('Page two', { id: page2 }),
        selectQuestion({
          title: 'Second choice',
          options: [
            { id: toEnd, title: 'To the end' },
            { id: toPage3, title: 'To page three' },
          ],
          rules: [
            { if: toEnd, goto: 'end' },
            { if: toPage3, goto: page3 },
          ],
        }),
        page('Page three', { id: page3 }),
        requiredTextQuestion('Question on page three'),
        page('Page four', { id: page4 }),
        textQuestion('Question on page four'),
        endPage(),
      ],
      onProjectCreated
    ).then((survey) => {
      visitSurvey(survey);

      pickOption('To page two');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.dataCy('e2e-page-number-2').should('exist');

      // An answer that ends the survey turns next into submit
      cy.dataCy('e2e-next-page').should('exist');
      pickOption('To the end');
      cy.dataCy('e2e-next-page').should('not.exist');
      cy.dataCy('e2e-submit-form').should('exist');

      // The answer on page two doesn't change where page one leads
      goToPreviousPage();
      cy.dataCy('e2e-page-number-1').should('exist');
      pickOption('To page four');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.dataCy('e2e-page-number-4').should('exist');
      cy.contains('Page four').should('exist');

      // Going back and forth again keeps the chosen answer
      goToPreviousPage();
      cy.dataCy('e2e-page-number-1').should('exist');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.dataCy('e2e-page-number-4').should('exist');

      submitSurvey();
      cy.dataCy('e2e-page-number-5').should('exist');
    });
  });

  it('only offers the pages after the current one as jump targets', () => {
    createSurveyWithFields(
      [
        firstPage(),
        textQuestion('Question on page one'),
        page('Page two'),
        selectQuestion({
          title: 'Where to?',
          options: [
            { id: uuidv4(), title: 'First answer' },
            { id: uuidv4(), title: 'Second answer' },
          ],
        }),
        page('Page three'),
        textQuestion('Question on page three'),
        endPage(),
      ],
      onProjectCreated
    ).then((survey) => {
      visitSurveyBuilder(survey);
      openLogicModalFor('Where to?');
      addJumpRule();

      jumpRule(0).find('[data-cy="e2e-logic-jump-target"] button').click();
      cy.get('[role="option"]').should('have.length', 2);
      cy.contains('[role="option"]', 'Page three').should('exist');
      cy.contains('[role="option"]', 'Ending').should('exist');
    });
  });

  it('creates survey with page logic and user fills in the survey based on that logic', () => {
    createSurveyWithFields(
      [
        firstPage(),
        textQuestion('Question on page one'),
        selectQuestion({
          title: 'Pick one',
          options: [
            { id: uuidv4(), title: 'First answer' },
            { id: uuidv4(), title: 'Second answer' },
          ],
        }),
        page('Page two', { nextPageId: 'end' }),
        textQuestion('Question on page two'),
        page('Page three'),
        textQuestion('Question on page three'),
        page('Page four'),
        textQuestion('Question on page four'),
        endPage(),
      ],
      onProjectCreated
    ).then((survey) => {
      const selectKey = fieldByTitle(survey.fields, 'Pick one').attributes.key;
      cy.intercept('PATCH', '**/ideas/*').as('updateIdea');

      visitSurvey(survey);
      pickOption('First answer');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.dataCy('e2e-page-number-2').should('exist');

      // Page two leads to the end
      cy.dataCy('e2e-next-page').should('not.exist');
      submitSurvey();
      cy.dataCy('e2e-page-number-5').should('exist');
      submittedIdea().then((idea) => {
        expect(idea[selectKey]).to.equal(
          optionByTitle(survey.fields, 'First answer').attributes.key
        );
      });
    });
  });

  it('creates survey with page logic and question logic where question logic takes precedence over page logic', () => {
    const toPage4 = uuidv4();
    const page3 = uuidv4();
    const page4 = uuidv4();

    createSurveyWithFields(
      [
        firstPage(),
        textQuestion('Question on page one'),
        page('Page two', { nextPageId: page3 }),
        textQuestion('Question on page two'),
        selectQuestion({
          title: 'Where to?',
          options: [
            { id: toPage4, title: 'To page four' },
            { id: uuidv4(), title: 'Anything else' },
          ],
          rules: [{ if: toPage4, goto: page4 }],
        }),
        page('Page three', { id: page3 }),
        textQuestion('Question on page three'),
        page('Page four', { id: page4 }),
        textQuestion('Question on page four'),
        endPage(),
      ],
      onProjectCreated
    ).then((survey) => {
      const page3Key = fieldByTitle(survey.fields, 'Question on page three')
        .attributes.key;
      cy.intercept('PATCH', '**/ideas/*').as('updateIdea');

      visitSurvey(survey);
      cy.clickInputFormPageButton('e2e-next-page');
      cy.dataCy('e2e-page-number-2').should('exist');

      // Without the jump's answer, the page's own next page applies
      pickOption('Anything else');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.dataCy('e2e-page-number-3').should('exist');
      cy.get(`input#${page3Key}`).type('question3');

      // The jump wins over the page's next page
      goToPreviousPage();
      cy.dataCy('e2e-page-number-2').should('exist');
      pickOption('To page four');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.dataCy('e2e-page-number-4').should('exist');
      cy.contains('Question on page four').should('exist');

      // The answer on page three, now skipped, isn't sent
      submitSurvey();
      submittedIdea().then((idea) => {
        expect(idea[page3Key]).to.equal(undefined);
      });
    });
  });
});
