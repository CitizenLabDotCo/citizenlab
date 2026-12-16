import { v4 as uuidv4 } from 'uuid';

import {
  createSurveyWithFields,
  endPage,
  fieldByTitle,
  firstPage,
  LogicSurvey,
  page,
  textQuestion,
  visitSurvey,
} from './logicUtils';

// Answers a statement of the matrix; rows and columns count from 0.
const answerStatement = (
  survey: LogicSurvey,
  statementRow: number,
  value: number
) => {
  const key = fieldByTitle(survey.fields, 'Your street').attributes.key;
  cy.get(`[id="${key}-${statementRow}-${value - 1}-radio"]`).click({
    force: true,
  });
};

describe('Survey logic on a matrix statement (respondent form)', () => {
  let projectId: string | undefined;

  beforeEach(() => {
    projectId = undefined;
    cy.setAdminLoginCookie();
  });

  afterEach(() => {
    if (projectId) cy.apiRemoveProject(projectId);
  });

  // Page 1: a matrix with Safety and Cleanliness, and "What makes it unsafe?"
  // only when Safety is 1. Cleanliness 1 jumps to the cleaning page; everyone
  // else goes to the general page, which ends the survey.
  const create = () => {
    const matrixId = uuidv4();
    const safetyId = uuidv4();
    const cleanlinessId = uuidv4();
    const cleaningPageId = uuidv4();
    const matrix = {
      id: matrixId,
      input_type: 'matrix_linear_scale',
      logic: {},
      required: false,
      enabled: true,
      title_multiloc: { en: 'Your street' },
      description_multiloc: {},
      maximum: 5,
      // The respondent form shows a column only for a labelled point, and
      // the builder labels each one.
      linear_scale_label_1_multiloc: { en: 'Very bad' },
      linear_scale_label_2_multiloc: { en: 'Bad' },
      linear_scale_label_3_multiloc: { en: 'Neutral' },
      linear_scale_label_4_multiloc: { en: 'Good' },
      linear_scale_label_5_multiloc: { en: 'Very good' },
      matrix_statements: [
        { id: safetyId, title_multiloc: { en: 'Safety' } },
        { id: cleanlinessId, title_multiloc: { en: 'Cleanliness' } },
      ],
    };
    const fields = [
      {
        ...firstPage(),
        logic: {
          jumps: [
            {
              when: {
                all: [
                  {
                    field: matrixId,
                    statement: cleanlinessId,
                    op: 'one_of',
                    value: [1],
                  },
                ],
              },
              goto: cleaningPageId,
            },
          ],
        },
      },
      matrix,
      {
        ...textQuestion('What makes it unsafe?'),
        logic: {
          display: {
            all: [
              {
                field: matrixId,
                statement: safetyId,
                op: 'one_of',
                value: [1],
              },
            ],
          },
        },
      },
      page('General page', { nextPageId: 'end' }),
      textQuestion('General question'),
      page('Cleaning page', { id: cleaningPageId }),
      textQuestion('Cleaning question'),
      endPage(),
    ];
    return createSurveyWithFields(fields, (id) => {
      projectId = id;
    });
  };

  it('jumps on the answer to its statement only', () => {
    create().then((survey) => {
      visitSurvey(survey);

      answerStatement(survey, 0, 1);
      answerStatement(survey, 1, 3);
      cy.clickInputFormPageButton('e2e-next-page');
      cy.contains('General question').should('exist');
      cy.contains('Cleaning question').should('not.exist');
    });
  });

  it('jumps when its statement has the answer', () => {
    create().then((survey) => {
      visitSurvey(survey);

      answerStatement(survey, 1, 1);
      cy.clickInputFormPageButton('e2e-next-page');
      cy.contains('Cleaning question').should('exist');
      cy.contains('General question').should('not.exist');
    });
  });

  it('shows a question for an answer to a statement', () => {
    create().then((survey) => {
      visitSurvey(survey);
      cy.contains('What makes it unsafe?').should('not.exist');

      answerStatement(survey, 1, 1);
      cy.contains('What makes it unsafe?').should('not.exist');

      answerStatement(survey, 0, 1);
      cy.contains('What makes it unsafe?').should('exist');

      answerStatement(survey, 0, 4);
      cy.contains('What makes it unsafe?').should('not.exist');
    });
  });
});
