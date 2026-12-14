import {
  closeLogicModal,
  logicModal,
  openLogicModal,
  pageNextShows,
  setPageNext,
} from './logicModal';
import { createSurveyProject } from './utils';

const firstPageRow = () => cy.dataCy('e2e-field-row').first();

describe('Survey page logic', () => {
  let projectId: string | undefined;
  let projectSlug: string | undefined;
  let phaseId: string | undefined;

  afterEach(() => {
    if (projectId) {
      cy.apiRemoveProject(projectId);
    }
  });

  beforeEach(() => {
    createSurveyProject(cy).then((res: any) => {
      projectId = res.projectId;
      projectSlug = res.projectSlug;
      phaseId = res.phaseId;

      cy.setAdminLoginCookie();
      cy.visit(
        `/admin/projects/${projectId}/phases/${phaseId}/survey-form/edit`
      );
      cy.dataCy('e2e-field-row').should('have.length', 3);

      // Add a new page
      cy.wait(1000);
      cy.addItemToFormBuilder('#toolbox_page');
      cy.dataCy('e2e-field-row').should('have.length', 4);
    });
  });

  it('correctly adds new page', () => {
    // The first page goes on to the next page, and can go to the new one
    openLogicModal(firstPageRow);
    pageNextShows('Next page');
    logicModal().find('[data-cy="e2e-logic-otherwise"] button').click();
    cy.contains('[role="option"]', 'Page 2').should('exist');
    cy.contains('[role="option"]', 'Ending').should('exist');
  });

  it('correctly updates page logic when removing pages', () => {
    // Create another age
    cy.wait(1000);
    cy.addItemToFormBuilder('#toolbox_page');

    cy.dataCy('e2e-field-row').should('have.length', 5);

    // Point first page to third page
    openLogicModal(firstPageRow);
    setPageNext('Page 3');
    pageNextShows('Page 3');
    closeLogicModal();

    // Delete third page, and the logic that goes to it
    cy.dataCy('e2e-field-row')
      .eq(3)
      .find('[data-cy="e2e-more-field-actions"]')
      .click();
    cy.get('.e2e-more-actions-list').contains('button', 'Delete').click();
    cy.dataCy('e2e-confirm-delete-page-and-logic').click();
    cy.dataCy('e2e-field-row').should('have.length', 4);

    // The first page goes on to the next page again
    openLogicModal(firstPageRow);
    pageNextShows('Next page');
  });

  it('works when filling out survey', () => {
    // Point first page to ending
    openLogicModal(firstPageRow);
    setPageNext('Ending');
    closeLogicModal();

    // Save
    cy.get('form').submit();
    // Make sure we see "Survey successfully saved" message
    cy.get('[data-testid="feedbackSuccessMessage"]');

    // Go to survey
    cy.visit(`/projects/${projectSlug}/surveys/new/${phaseId}`);

    // Expect submit button to be there, proving that page 1 goes straight to the end
    // of the survey (and not to page 2)
    cy.dataCy('e2e-submit-form').should('exist');
    cy.wait(2000);
    cy.dataCy('e2e-submit-form').click();

    // Expect to be on success page and return to project
    cy.wait(1000);
    cy.dataCy('e2e-after-submission').click();
    cy.location('pathname').should('eq', `/en/projects/${projectSlug}`);
  });
});
