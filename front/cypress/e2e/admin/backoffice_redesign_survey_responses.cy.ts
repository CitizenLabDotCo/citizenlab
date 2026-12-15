import moment = require('moment');

import { randomString } from '../../support/commands';

describe('Redesigned Manage view of a native survey', () => {
  let projectId: string;
  let phaseId: string;
  const answers = [`Quiet ${randomString()}`, `Busy ${randomString()}`];

  before(() => {
    cy.apiCreateProject({
      title: randomString(),
      descriptionPreview: randomString(),
      publicationStatus: 'published',
    }).then((project) => {
      projectId = project.body.data.id;

      return cy
        .apiCreatePhase({
          projectId,
          title: randomString(),
          startAt: moment().subtract(1, 'month').format('DD/MM/YYYY'),
          participationMethod: 'native_survey',
          canPost: true,
          canComment: true,
          canReact: true,
          nativeSurveyButtonMultiloc: { en: 'Take the survey' },
          nativeSurveyTitleMultiloc: { en: 'Survey' },
        })
        .then((phase) => {
          phaseId = phase.body.data.id;

          return cy.apiCreateSurveyQuestions(phaseId, ['page', 'text']);
        })
        .then((survey) => {
          const textKey = survey.body.data[1].attributes.key;

          answers.forEach((answer) => {
            cy.apiCreateSurveyResponse({
              phase_id: phaseId,
              fields: { [textKey]: answer },
            });
          });
        });
    });
  });

  beforeEach(() => {
    cy.setAdminLoginCookie();
  });

  after(() => {
    cy.apiRemoveProject(projectId);
  });

  it('lists, searches and opens the responses', () => {
    cy.visit(
      `admin/projects/${projectId}/phases/${phaseId}/ideas?project_backoffice_redesign`
    );

    cy.contains('2 responses').should('be.visible');
    cy.get('[data-cy^="e2e-response-row-"]').should('have.length', 2);
    cy.contains(answers[0]).should('be.visible');

    cy.get('[data-cy="e2e-input-manager-search-toggle"]').click();
    cy.get('[data-cy="e2e-input-manager-search"] input').type('Quiet');
    cy.contains('1 response').should('be.visible');
    cy.get('[data-cy^="e2e-response-row-"]').should('have.length', 1);

    cy.get('[data-cy^="e2e-response-row-"] button').first().click();
    cy.get('#e2e-side-modal-content').should('contain', answers[0]);
  });
});
