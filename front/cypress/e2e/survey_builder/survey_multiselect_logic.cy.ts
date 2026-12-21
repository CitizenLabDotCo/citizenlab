import { v4 as uuidv4 } from 'uuid';

import {
  createSurveyWithFields,
  endPage,
  firstPage,
  multiselectQuestion,
  optionId,
  page,
  textQuestion,
  toggleOption,
  visitSurvey,
} from './logicUtils';

const options = (...titles: string[]) =>
  titles.map((title) => ({ id: uuidv4(), title }));

describe('Survey jumps on a multiple choice question (respondent form)', () => {
  let projectId: string | undefined;

  beforeEach(() => {
    projectId = undefined;
    cy.setAdminLoginCookie();
  });

  afterEach(() => {
    if (projectId) cy.apiRemoveProject(projectId);
  });

  // Page 1: Toppings. Cheese and Olives together go to the end; otherwise
  // Cheese goes to the cheese page. The rules overlap: the first one wins.
  // Everyone else goes on to the next page.
  const create = () => {
    const toppings = multiselectQuestion({
      title: 'Toppings',
      options: options('Cheese', 'Olives', 'Basil'),
    });
    const cheese = optionId(toppings, 'Cheese');
    const olives = optionId(toppings, 'Olives');
    const cheesePageId = uuidv4();
    const fields = [
      {
        ...firstPage(),
        logic: {
          jumps: [
            {
              when: {
                all: [
                  {
                    field: toppings.id,
                    op: 'contains_all',
                    value: [cheese, olives],
                  },
                ],
              },
              goto: 'end',
            },
            {
              when: {
                all: [
                  { field: toppings.id, op: 'contains_any', value: [cheese] },
                ],
              },
              goto: cheesePageId,
            },
          ],
        },
      },
      toppings,
      page('Next page'),
      textQuestion('Next question'),
      page('Cheese page', { id: cheesePageId }),
      textQuestion('Cheese question'),
      endPage(),
    ];
    return createSurveyWithFields(fields, (id) => {
      projectId = id;
    });
  };

  it('follows the first rule that matches', () => {
    create().then((survey) => {
      visitSurvey(survey);

      // A page whose rule goes to the end submits the survey.
      toggleOption('Cheese');
      cy.dataCy('e2e-next-page').should('exist');
      toggleOption('Olives');
      cy.dataCy('e2e-submit-form').should('exist');
      cy.dataCy('e2e-next-page').should('not.exist');
    });
  });

  it('follows a later rule when the first does not match', () => {
    create().then((survey) => {
      visitSurvey(survey);

      toggleOption('Cheese');
      toggleOption('Basil');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.contains('Cheese question').should('exist');
      cy.contains('Next question').should('not.exist');
    });
  });

  it('goes on to the next page when no rule matches', () => {
    create().then((survey) => {
      visitSurvey(survey);

      toggleOption('Basil');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.contains('Next question').should('exist');
    });
  });
});
