import { v4 as uuidv4 } from 'uuid';

import {
  adminRequest,
  createSurveyWithFields,
  CustomFieldsResponse,
  endPage,
  fieldByTitle,
  firstPage,
  goToPreviousPage,
  LogicSurvey,
  optionByTitle,
  optionId,
  page,
  pickOption,
  selectQuestion,
  textQuestion,
  visitSurvey,
  visitSurveyBuilder,
} from './logicUtils';
import {
  addDisplayCondition,
  closeLogicModal,
  displayRule,
  openLogicModalFor,
  pickInSelect,
} from './logicModal';

// Page 1: Colour, Pet and "Why?". Page 2: "More". Page 3: "Red cats".
const colourAndPet = () => {
  const colour = selectQuestion({
    title: 'Colour',
    options: [
      { id: uuidv4(), title: 'Red' },
      { id: uuidv4(), title: 'Blue' },
    ],
  });
  const pet = selectQuestion({
    title: 'Pet',
    options: [
      { id: uuidv4(), title: 'Cat' },
      { id: uuidv4(), title: 'Dog' },
    ],
  });
  return { colour, pet };
};

describe('Survey logic on several conditions', () => {
  let projectId: string | undefined;

  beforeEach(() => {
    projectId = undefined;
    cy.setAdminLoginCookie();
  });

  afterEach(() => {
    if (projectId) cy.apiRemoveProject(projectId);
  });

  it('shows a question when at least one of its conditions is true, set up in the builder', () => {
    const { colour, pet } = colourAndPet();
    createSurveyWithFields(
      [
        firstPage(),
        colour,
        pet,
        textQuestion('Why?'),
        page('Second page'),
        textQuestion('More'),
        endPage(),
      ],
      (id) => {
        projectId = id;
      }
    ).then((survey: LogicSurvey) => {
      visitSurveyBuilder(survey);
      openLogicModalFor('Why?');
      addDisplayCondition('Why?', {
        question: 'Colour',
        operator: 'is one of',
      });

      // A second and a third condition; the third goes again.
      displayRule().find('[data-cy="e2e-logic-add-rule-condition"]').click();
      pickInSelect(
        displayRule().find('[data-cy="e2e-logic-condition-question"]').eq(1),
        'Pet'
      );
      displayRule().find('[data-cy="e2e-logic-add-rule-condition"]').click();
      displayRule()
        .find('[data-cy="e2e-logic-remove-condition"]')
        .should('have.length', 3)
        .eq(2)
        .click();
      displayRule()
        .find('[data-cy="e2e-logic-remove-condition"]')
        .should('have.length', 2);
      pickInSelect(
        displayRule().find('[data-cy="e2e-logic-condition-match"]'),
        'At least one condition must be true'
      );
      displayRule().should('contain', 'Or');
      closeLogicModal();

      cy.intercept(
        'PATCH',
        `/web_api/v1/phases/${survey.phaseId}/custom_fields/update_all`
      ).as('saveFields');
      cy.get('form').submit();
      cy.wait('@saveFields').its('response.statusCode').should('eq', 200);

      adminRequest<CustomFieldsResponse>({
        method: 'GET',
        url: `web_api/v1/phases/${survey.phaseId}/custom_fields`,
      }).then((response) => {
        expect(
          fieldByTitle(response.body, 'Why?').attributes.logic.display
        ).to.deep.equal({
          any: [
            {
              field: fieldByTitle(survey.fields, 'Colour').id,
              op: 'one_of',
              value: [optionByTitle(survey.fields, 'Red').id],
            },
            {
              field: fieldByTitle(survey.fields, 'Pet').id,
              op: 'one_of',
              value: [optionByTitle(survey.fields, 'Cat').id],
            },
          ],
        });
      });

      visitSurvey(survey);
      cy.contains('Why?').should('not.exist');
      pickOption('Blue');
      pickOption('Dog');
      cy.contains('Why?').should('not.exist');
      pickOption('Cat');
      cy.contains('Why?').should('exist');
    });
  });

  it('jumps only when all conditions of a rule are true', () => {
    const { colour, pet } = colourAndPet();
    const redCatsPageId = uuidv4();
    createSurveyWithFields(
      [
        {
          ...firstPage(),
          logic: {
            jumps: [
              {
                when: {
                  all: [
                    {
                      field: colour.id,
                      op: 'one_of',
                      value: [optionId(colour, 'Red')],
                    },
                    {
                      field: pet.id,
                      op: 'one_of',
                      value: [optionId(pet, 'Cat')],
                    },
                  ],
                },
                goto: redCatsPageId,
              },
            ],
          },
        },
        colour,
        pet,
        page('Second page'),
        textQuestion('More'),
        page('Red cats', { id: redCatsPageId }),
        textQuestion('Tell us about your red cat'),
        endPage(),
      ],
      (id) => {
        projectId = id;
      }
    ).then((survey: LogicSurvey) => {
      visitSurvey(survey);
      pickOption('Red');
      pickOption('Dog');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.contains('More').should('exist');

      goToPreviousPage();
      pickOption('Cat');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.contains('Tell us about your red cat').should('exist');
      cy.contains('More').should('not.exist');
    });
  });
});
