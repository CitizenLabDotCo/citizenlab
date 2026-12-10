import { randomString } from '../../../support/commands';

const createModal = () => cy.dataCy('e2e-create-phase-modal');
const createButton = () => cy.dataCy('e2e-create-phase');

describe('Creating a phase from its title and dates', () => {
  let projectId: string;

  beforeEach(() => {
    cy.apiCreateProject({
      title: randomString(),
      descriptionPreview: randomString(),
      publicationStatus: 'draft',
    }).then((project) => {
      projectId = project.body.data.id;
    });
    cy.setConsentAndAdminLoginCookies();
  });

  afterEach(() => {
    cy.apiRemoveProject(projectId);
  });

  it('asks for a title, saves the phase once and opens it with its settings', () => {
    cy.intercept('POST', `**/web_api/v1/projects/${projectId}/phases`).as(
      'createPhase'
    );
    cy.visit(`/admin/projects/${projectId}?project_backoffice_redesign`);
    // A project without phases starts with the participation panel closed.
    cy.get('#e2e-setup-card-methods').find('button').click();
    cy.get('[aria-label="Add phase"]').first().click();
    cy.get('[role="dialog"]')
      .contains(/^Ideation$/)
      .click();

    createModal().should('contain', 'Ideation setup');
    createButton().should('have.attr', 'aria-disabled', 'true');
    createButton().click();
    cy.get('@createPhase.all').should('have.length', 0);

    cy.get('#create-phase-title').type('Collect ideas');
    createButton().should('not.have.attr', 'aria-disabled');
    createButton().click();
    cy.wait('@createPhase').then(({ response }) => {
      expect(response?.statusCode).to.eq(201);
      const { attributes } = response?.body.data;
      expect(attributes.participation_method).to.eq('ideation');
      expect(attributes.title_multiloc.en).to.eq('Collect ideas');
      expect(attributes.start_at).to.be.a('string');
      expect(attributes.end_at).to.be.a('string');
      cy.location('pathname').should(
        'include',
        `/phases/${response?.body.data.id}/setup`
      );
    });

    createModal().should('not.exist');
    cy.contains('You have unsaved changes').should('not.exist');
    cy.get('#phase-build-panel-title').should('have.value', 'Collect ideas');
    cy.contains('button', 'Emails and notifications').click();
    cy.contains('button', 'Emails and notifications').should(
      'have.attr',
      'aria-expanded',
      'true'
    );
    cy.get('@createPhase.all').should('have.length', 1);
  });

  it('goes back to the project when cancelled from a link', () => {
    cy.intercept('POST', `**/web_api/v1/projects/${projectId}/phases`).as(
      'createPhase'
    );
    cy.visit(
      `/admin/projects/${projectId}/phases/new?project_backoffice_redesign&participation_method=information`
    );
    createModal().should('contain', 'Information setup');
    cy.dataCy('e2e-create-phase-cancel').click();
    createModal().should('not.exist');
    cy.location('pathname').should('not.include', '/phases/new');
    cy.get('@createPhase.all').should('have.length', 0);
  });

  it('keeps the modal open with the errors when the phase is refused', () => {
    cy.intercept('POST', `**/web_api/v1/projects/${projectId}/phases`, {
      statusCode: 422,
      body: { errors: { base: [{ error: 'has_other_overlapping_phases' }] } },
    }).as('refusedPhase');
    cy.visit(
      `/admin/projects/${projectId}/phases/new?project_backoffice_redesign&participation_method=voting`
    );
    cy.get('#create-phase-title').type('Vote on the budget');
    createButton().click();
    cy.wait('@refusedPhase');
    createModal().should('contain', 'Projects cannot have overlapping phases');
    cy.location('pathname').should('include', '/phases/new');
  });

  it('leaves the dates to pick after a phase without an end', () => {
    cy.apiCreatePhase({
      projectId,
      title: randomString(),
      startAt: new Date(Date.now() - 86400000).toISOString(),
      participationMethod: 'information',
    });
    cy.visit(
      `/admin/projects/${projectId}/phases/new?project_backoffice_redesign&participation_method=ideation`
    );
    cy.get('#create-phase-title').type('After the open phase');
    createButton().should('have.attr', 'aria-disabled', 'true');
  });

  it('creates a survey alongside the timeline', () => {
    cy.intercept('POST', `**/web_api/v1/projects/${projectId}/phases`).as(
      'createPhase'
    );
    cy.visit(
      `/admin/projects/${projectId}/phases/new?project_backoffice_redesign&placement=standalone`
    );
    createModal().should('contain', 'Survey setup');
    cy.get('#create-phase-title').type('Survey for the neighbourhood');
    createButton().click();
    cy.wait('@createPhase').then(({ response }) => {
      expect(response?.statusCode).to.eq(201);
      expect(response?.body.data.attributes.placement_type).to.eq('standalone');
      cy.location('pathname').should(
        'include',
        `/phases/${response?.body.data.id}/setup`
      );
    });
    cy.contains('button', 'Survey form').should('be.visible');
  });

  it('warns about the shared ideation form, then closes the warning on the way to it', () => {
    cy.apiCreatePhase({
      projectId,
      title: randomString(),
      startAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      endAt: new Date(Date.now() - 86400000).toISOString(),
      participationMethod: 'ideation',
    });
    cy.visit(
      `/admin/projects/${projectId}/phases/new?project_backoffice_redesign&participation_method=ideation`
    );
    cy.get('#create-phase-title').type('Another ideation phase');
    createButton().click();
    cy.location('pathname').should('include', '/setup');
    cy.contains('button', 'Idea form').click();
    cy.contains('a, button', 'Edit form').click();
    cy.dataCy('e2e-form-input-edit-warning-modal')
      .contains('button', 'Yes, continue')
      .click();
    cy.location('pathname').should('include', '/form/edit');
    cy.dataCy('e2e-form-input-edit-warning-modal').should('not.exist');
  });
});
