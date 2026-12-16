import { v4 as uuidv4 } from 'uuid';

import {
  createSurveyWithFields,
  endPage,
  fieldByTitle,
  firstPage,
  LogicSurvey,
  numberQuestion,
  page,
  shownWhen,
  textQuestion,
  visitSurvey,
} from './logicUtils';

type Idea = Record<string, unknown>;

const keyOf = (survey: LogicSurvey, title: string) =>
  fieldByTitle(survey.fields, title).attributes.key;

const typeAge = (survey: LogicSurvey, age: string) =>
  cy
    .get(`#${keyOf(survey, 'Age')}`)
    .clear()
    .type(age);

describe('Survey logic on a number question (respondent form)', () => {
  let projectId: string | undefined;

  beforeEach(() => {
    projectId = undefined;
    cy.setAdminLoginCookie();
  });

  afterEach(() => {
    if (projectId) cy.apiRemoveProject(projectId);
  });

  // Page 1: Age, and "Why so wise?" only from 65. Under 18 jumps to the kids
  // page; everyone else goes to the adults page, which ends the survey.
  const create = () => {
    const age = numberQuestion('Age');
    const kidsPageId = uuidv4();
    const fields = [
      {
        ...firstPage(),
        logic: {
          jumps: [
            {
              when: { all: [{ field: age.id, op: 'lt', value: 18 }] },
              goto: kidsPageId,
            },
          ],
        },
      },
      age,
      shownWhen(textQuestion('Why so wise?'), age, 'gte', 65),
      page('Adults page', { nextPageId: 'end' }),
      textQuestion('Adults question'),
      page('Kids page', { id: kidsPageId }),
      textQuestion('Kids question'),
      endPage(),
    ];
    return createSurveyWithFields(fields, (id) => {
      projectId = id;
    });
  };

  it('jumps when the answer is less than the rule says', () => {
    create().then((survey) => {
      visitSurvey(survey);

      typeAge(survey, '15.5');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.contains('Kids question').should('exist');
      cy.contains('Adults question').should('not.exist');
    });
  });

  it('goes on to the next page otherwise, and sends the answer as a number', () => {
    create().then((survey) => {
      const ageKey = keyOf(survey, 'Age');
      visitSurvey(survey);

      typeAge(survey, '30');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.contains('Adults question').should('exist');

      cy.intercept('PATCH', '**/ideas/*', (request) => {
        if (request.body.idea?.publication_status === 'published') {
          request.alias = 'publishIdea';
        }
      });
      cy.clickInputFormPageButton('e2e-submit-form');
      cy.wait('@publishIdea').then((interception) => {
        const idea: Idea = interception.request.body.idea;
        expect(idea[ageKey]).to.equal(30);
      });
    });
  });

  it('shows a question while the answer is at least the number', () => {
    create().then((survey) => {
      visitSurvey(survey);
      cy.contains('Why so wise?').should('not.exist');

      typeAge(survey, '70');
      cy.contains('Why so wise?').should('exist');

      typeAge(survey, '6');
      cy.contains('Why so wise?').should('not.exist');
    });
  });
});
