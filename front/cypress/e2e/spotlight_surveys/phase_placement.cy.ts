import { addMonths, format, subMonths } from 'date-fns';

import { randomString } from '../../support/commands';

// The spotlight surveys request only starts once the project page has loaded,
// redirected to `project-page` and mounted the sidebar. `cy.wait()` bounds
// time-to-request by `requestTimeout`, which this suite leaves at Cypress's 5s
// default -- too short for that chain. The response phase keeps its default.
const PAGE_DATA_REQUEST_TIMEOUT = 30000;

describe('Moving a survey phase on and off the timeline', () => {
  let projectId = '';
  let surveyPhaseId = '';
  let spotlightPhaseId = '';

  before(() => {
    cy.apiCreateProject({
      title: randomString(),
      descriptionPreview: randomString(),
      publicationStatus: 'published',
    }).then((project) => {
      projectId = project.body.data.id;

      cy.apiCreateNativeSurveyPhase({
        projectId,
        title: randomString(),
        startAt: format(subMonths(new Date(), 1), 'dd/MM/yyyy'),
        endAt: format(addMonths(new Date(), 1), 'dd/MM/yyyy'),
      }).then((phase) => {
        surveyPhaseId = phase.body.data.id;
      });

      cy.apiCreateNativeSurveyPhase({
        projectId,
        title: randomString(),
        startAt: format(subMonths(new Date(), 1), 'dd/MM/yyyy'),
        endAt: format(addMonths(new Date(), 1), 'dd/MM/yyyy'),
        placementType: 'standalone',
      }).then((phase) => {
        spotlightPhaseId = phase.body.data.id;
      });
    });
  });

  beforeEach(() => {
    cy.setAdminLoginCookie();
    // The tests move this phase around, and a retry re-runs the body without
    // re-running `before`, so put it back on the timeline first.
    cy.apiEditPhase({
      phaseId: surveyPhaseId,
      placement_type: 'on_timeline',
    });
    cy.intercept('PATCH', `**/phases/${surveyPhaseId}`).as('updatePhase');
  });

  after(() => {
    cy.apiRemoveProject(projectId);
  });

  // The old flow's button is aria-disabled, the redesign's natively disabled.
  const isConfirmDisabled = ($button: JQuery<HTMLElement>) =>
    $button.is(':disabled') || $button.attr('aria-disabled') === 'true';

  const confirmButtonShouldBeDisabled = () =>
    cy.dataCy('e2e-phase-placement-confirm').should(($button) => {
      expect(isConfirmDisabled($button)).to.eq(true);
    });

  // The confirm button stays disabled until the timeline phases have loaded.
  const confirmMove = () => {
    cy.dataCy('e2e-phase-placement-confirm')
      .should(($button) => {
        expect(isConfirmDisabled($button)).to.eq(false);
      })
      .click();
  };

  describe('in the old back office', () => {
    it('moves the survey off the timeline and back onto it', () => {
      cy.visit(`/admin/projects/${projectId}/phases/${surveyPhaseId}/setup`);

      cy.dataCy('e2e-phase-placement-move')
        .should('contain', 'Move to spotlight surveys')
        .click();
      confirmMove();
      cy.wait('@updatePhase')
        .its('response.body.data.attributes.placement_type')
        .should('eq', 'standalone');
      cy.contains('This is a spotlight survey.').should('exist');

      cy.dataCy('e2e-phase-placement-move')
        .should('contain', 'Move to timeline')
        .click();
      confirmMove();
      cy.wait('@updatePhase')
        .its('response.body.data.attributes.placement_type')
        .should('eq', 'on_timeline');
      cy.contains('This survey is a phase on the project timeline.').should(
        'exist'
      );
    });

    it('cannot be moved while the form has unsaved changes', () => {
      cy.visit(`/admin/projects/${projectId}/phases/${surveyPhaseId}/setup`);
      cy.get('#title').first().type(' edited');

      cy.dataCy('e2e-phase-placement-move')
        .find('button')
        .should('have.attr', 'aria-disabled', 'true');
      cy.contains('Save your changes before you move the survey.').should(
        'exist'
      );
    });
  });

  describe('in the redesigned back office', () => {
    beforeEach(() => {
      cy.intercept(
        'GET',
        `**/projects/${projectId}/phases?placement_type=standalone`
      ).as('spotlightSurveys');
      cy.visit(`/admin/projects/${projectId}?project_backoffice_redesign`);
      cy.location('pathname').should(
        'include',
        `/admin/projects/${projectId}/project-page`
      );
      cy.wait('@spotlightSurveys', {
        requestTimeout: PAGE_DATA_REQUEST_TIMEOUT,
      });
    });

    // The rail only offers delete; a survey moves from its placement setting.
    const moveFromSetup = (label: string, placementType: string) => {
      cy.contains('label', label).click();
      confirmMove();
      cy.wait('@updatePhase')
        .its('response.body.data.attributes.placement_type')
        .should('eq', placementType);
    };

    it('moves the survey from its placement setting', () => {
      cy.visit(
        `/admin/projects/${projectId}/phases/${surveyPhaseId}/setup?project_backoffice_redesign`
      );
      moveFromSetup('Spotlight', 'standalone');
      moveFromSetup('Appears on the timeline', 'on_timeline');
    });

    it('shows conflicting dates in the survey setup and allows cancelling the move', () => {
      cy.apiCreateNativeSurveyPhase({
        projectId,
        title: randomString(),
        startAt: format(subMonths(new Date(), 1), 'dd/MM/yyyy'),
        endAt: format(addMonths(new Date(), 1), 'dd/MM/yyyy'),
        placementType: 'standalone',
      }).then((phase) => {
        const phaseId = phase.body.data.id;
        cy.intercept('PATCH', `**/phases/${phaseId}`).as('moveSpotlight');
        cy.visit(
          `/admin/projects/${projectId}/phases/${phaseId}/setup?project_backoffice_redesign`
        );

        cy.contains('label', 'Appears on the timeline').click();
        cy.contains('Change the dates').should('be.visible');
        confirmButtonShouldBeDisabled();
        cy.get('[role="dialog"]')
          .find('.e2e-date-phase-picker-input')
          .should('be.visible');
        cy.get('[role="dialog"]').contains('button', 'Cancel').click();

        cy.get(
          `input[name="survey-placement-${phaseId}"][value="standalone"]`
        ).should('be.checked');
        cy.get('@moveSpotlight.all').should('have.length', 0);
      });
    });

    it('allows moving when the project page layout does not exist', () => {
      cy.apiCreateNativeSurveyPhase({
        projectId,
        title: randomString(),
        startAt: format(addMonths(new Date(), 3), 'dd/MM/yyyy'),
        endAt: format(addMonths(new Date(), 4), 'dd/MM/yyyy'),
        placementType: 'standalone',
      }).then((phase) => {
        const phaseId = phase.body.data.id;
        cy.intercept(
          'GET',
          `**/projects/${projectId}/content_builder_layouts/project_page`,
          {
            statusCode: 404,
            body: '',
          }
        );
        cy.intercept('PATCH', `**/phases/${phaseId}`).as('moveWithoutLayout');
        cy.visit(
          `/admin/projects/${projectId}/phases/${phaseId}/setup?project_backoffice_redesign`
        );
        cy.contains('label', 'Appears on the timeline').click();
        confirmMove();
        cy.wait('@moveWithoutLayout')
          .its('response.body.data.attributes.placement_type')
          .should('eq', 'on_timeline');
      });
    });

    it('shows a loading error and lets the manager retry before moving', () => {
      cy.apiCreateNativeSurveyPhase({
        projectId,
        title: randomString(),
        startAt: format(addMonths(new Date(), 5), 'dd/MM/yyyy'),
        endAt: format(addMonths(new Date(), 6), 'dd/MM/yyyy'),
        placementType: 'standalone',
      }).then((phase) => {
        const phaseId = phase.body.data.id;
        let failLayoutRequest = true;
        cy.intercept(
          'GET',
          `**/projects/${projectId}/content_builder_layouts/project_page`,
          (request) => {
            if (failLayoutRequest) request.reply({ statusCode: 503, body: '' });
            else {
              request.alias = 'retriedLayout';
              request.continue();
            }
          }
        );
        cy.intercept('PATCH', `**/phases/${phaseId}`).as('moveAfterRetry');
        cy.visit(
          `/admin/projects/${projectId}/phases/${phaseId}/setup?project_backoffice_redesign`
        );
        cy.contains('label', 'Appears on the timeline').click();
        cy.contains(
          'Could not load the information needed to move this survey. Try again.'
        ).should('be.visible');
        confirmButtonShouldBeDisabled();
        cy.then(() => {
          failLayoutRequest = false;
        });
        cy.get('[role="dialog"]')
          .contains('button', 'Retry')
          // Pending (and ignoring presses) while a load is still running.
          .should(($button) => expect($button).not.to.have.attr('data-pending'))
          .click();
        cy.wait('@retriedLayout').its('response.statusCode').should('eq', 200);
        confirmMove();
        cy.wait('@moveAfterRetry')
          .its('response.body.data.attributes.placement_type')
          .should('eq', 'on_timeline');
      });
    });

    it('deletes a spotlight survey from its trash button in the rail', () => {
      // The participation panel starts closed in windows up to 1440 px wide.
      cy.viewport(1600, 900);
      cy.dataCy(`e2e-delete-phase-${spotlightPhaseId}`).focus().click();
      cy.get('[role="alertdialog"] input').type('DELETE');
      cy.dataCy('e2e-confirm-delete-phase')
        .should('not.have.attr', 'aria-disabled', 'true')
        .click();

      cy.dataCy(`e2e-delete-phase-${spotlightPhaseId}`).should('not.exist');
    });
  });
});
