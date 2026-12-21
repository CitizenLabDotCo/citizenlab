import { randomString } from '../../../support/commands';
import moment = require('moment');

describe('Form builder page element', () => {
  const projectTitle = randomString();
  const projectDescriptionPreview = randomString(30);
  let projectId: string;
  let projectSlug: string;
  let phaseId: string;

  beforeEach(() => {
    if (projectId) {
      cy.apiRemoveProject(projectId);
    }

    cy.apiCreateProject({
      title: projectTitle,
      descriptionPreview: projectDescriptionPreview,
      publicationStatus: 'published',
    })
      .then((project) => {
        projectId = project.body.data.id;
        projectSlug = project.body.data.attributes.slug;
        return cy.apiCreatePhase({
          projectId,
          title: 'firstPhaseTitle',
          startAt: moment().subtract(9, 'month').format('DD/MM/YYYY'),
          participationMethod: 'native_survey',
          nativeSurveyButtonMultiloc: { en: 'Take the survey' },
          nativeSurveyTitleMultiloc: { en: 'Survey' },
          canPost: true,
          canComment: true,
          canReact: true,
        });
      })
      .then((phase) => {
        phaseId = phase.body.data.id;
      });

    cy.setAdminLoginCookie();
  });

  it('adds page element and tests settings', () => {
    cy.visit(`admin/projects/${projectId}/phases/${phaseId}/survey-form/edit`);

    cy.dataCy('e2e-page');
    cy.wait(2000);

    // Add page element using the custom command
    cy.addItemToFormBuilder('#toolbox_page');

    cy.get('#e2e-field-group-title-multiloc').type('Page title', {
      force: true,
    });
    cy.dataCy('e2e-field-group-description-multiloc')
      .click()
      .type('Page description');

    // Add number field to the next page
    cy.addItemToFormBuilder('#toolbox_number');
    cy.get('#e2e-title-multiloc').type('Number', { force: true });

    // Should show success message on saving
    cy.get('form').submit();
    cy.get('[data-testid="feedbackSuccessMessage"]').should('exist');

    // Reload page
    cy.visit(`admin/projects/${projectId}/phases/${phaseId}/survey-form/edit`);
    cy.contains('Page title').click();

    // Confirm the settings are loaded correctly
    cy.contains('Page title').should('exist');
    cy.contains('Page description').should('exist');

    // Go to the survey page
    cy.visit(`/projects/${projectSlug}/ideas/new/${phaseId}`);

    // Go to the next page
    cy.dataCy('e2e-next-page').should('be.visible');
    cy.dataCy('e2e-next-page').click();
    cy.wait(1000);

    // Save survey response
    cy.contains('Submit').should('exist');
    cy.contains('Submit').click();

    // Check that we're on final page and return to project
    cy.dataCy('e2e-after-submission').should('exist');
    cy.dataCy('e2e-after-submission').click();

    // Make sure we're back at the project
    cy.url().should('include', `projects/${projectSlug}`);
  });

  it('does not let the user delete the first page while it has questions, or the only page', () => {
    cy.visit(`admin/projects/${projectId}/phases/${phaseId}/survey-form/edit`);

    // Add a second page using the custom command
    cy.dataCy('e2e-page');
    cy.wait(2000);
    cy.addItemToFormBuilder('#toolbox_page');

    cy.get('#e2e-field-group-title-multiloc').type('Page title', {
      force: true,
    });
    cy.dataCy('e2e-field-group-description-multiloc')
      .click()
      .type('Page description');
    cy.dataCy('e2e-form-builder-close-settings').click({
      force: true,
    });

    // The first page has a question, so it can't be deleted
    cy.dataCy('e2e-field-row')
      .first()
      .find('[data-cy="e2e-more-field-actions"]')
      .should('not.exist');

    // The second page can
    cy.contains('[data-cy="e2e-field-row"]', 'Page title')
      .find('[data-cy="e2e-more-field-actions"]')
      .click();
    cy.get('.e2e-more-actions-list button').contains('Delete').click();
    cy.contains('[data-cy="e2e-field-row"]', 'Page title').should('not.exist');

    // The only page can't be deleted
    cy.dataCy('e2e-field-row')
      .first()
      .find('[data-cy="e2e-more-field-actions"]')
      .should('not.exist');
  });
});
