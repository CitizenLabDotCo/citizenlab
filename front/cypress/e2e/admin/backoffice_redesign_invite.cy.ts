import moment = require('moment');

import { randomEmail, randomString } from '../../support/commands';

describe('Invitation to the new back office', () => {
  const email = randomEmail();
  const password = randomString(12);
  let adminId: string;
  let projectId: string;
  let phaseId: string;

  before(() => {
    cy.apiUpdateAppConfiguration({
      settings: {
        project_backoffice_redesign: { allowed: true, enabled: false },
      },
    });
    cy.apiCreateAdmin('Nia', 'Admin', email, password).then((response) => {
      adminId = response.body.data.id;
    });
    cy.apiCreateProject({
      title: randomString(),
      descriptionPreview: randomString(30),
      publicationStatus: 'published',
    })
      .then((project) => {
        projectId = project.body.data.id;
        return cy.apiCreatePhase({
          projectId,
          title: randomString(),
          startAt: moment().subtract(1, 'month').format('DD/MM/YYYY'),
          participationMethod: 'ideation',
          canPost: true,
          canComment: true,
          canReact: true,
        });
      })
      .then((phase) => {
        phaseId = phase.body.data.id;
      });
  });

  beforeEach(() => {
    cy.setLoginCookie(email, password);
    cy.setConsentCookie();
  });

  after(() => {
    cy.apiRemoveProject(projectId);
    cy.apiRemoveUser(adminId);
    cy.apiUpdateAppConfiguration({
      settings: {
        project_backoffice_redesign: { allowed: false, enabled: false },
      },
    });
  });

  it('waits for a regular page instead of opening over the form editor', () => {
    // The support file stubs this request to keep the invitation out of other
    // specs; this later stub wins and leaves the response as the API sends it.
    cy.intercept('GET', '**/web_api/v1/users/me', (request) => {
      request.continue();
    });

    cy.visit(`/admin/projects/${projectId}/phases/${phaseId}/form/edit`);
    cy.get('[data-cy="e2e-survey-form-builder"]');
    cy.contains('Your new project experience is here').should('not.exist');

    cy.contains('button', 'Go back').click();
    cy.get('[role="dialog"]').contains('Your new project experience is here');

    cy.get('[role="dialog"]').contains('button', 'Not now').click();
    cy.get('[role="dialog"]').should('not.exist');
  });
});
