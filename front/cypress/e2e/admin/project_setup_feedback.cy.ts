import { randomString } from '../../support/commands';

// The card id sits on a wrapper; its header button is the first button inside.
const setupCard = (card: string) =>
  cy.get(`#e2e-setup-card-${card} button`).first();

describe('Project setup feedback', () => {
  let projectId: string;

  beforeEach(() => {
    cy.apiCreateProject({
      title: randomString(),
      descriptionPreview: randomString(),
      publicationStatus: 'draft',
    }).then(({ body }) => {
      projectId = body.data.id;
    });
    cy.setConsentAndAdminLoginCookies();
  });

  afterEach(() => {
    cy.apiRemoveProject(projectId);
  });

  it('recognizes completed general information and explains topic tags', () => {
    cy.visit(`/admin/projects/${projectId}?project_backoffice_redesign`);
    cy.get('#e2e-setup-card-general').should('contain', 'Ready');
    cy.get('div[id^="e2e-setup-card-"]').then((cards) => {
      expect([...cards].map((card) => card.id)).to.deep.equal([
        'e2e-setup-card-general',
        'e2e-setup-card-homepage-card',
        'e2e-setup-card-area',
        'e2e-setup-card-topics',
        'e2e-setup-card-project-page',
        'e2e-setup-card-methods',
      ]);
    });
    setupCard('homepage-card').click();
    setupCard('homepage-card').click().trigger('pointerout', {
      eventConstructor: 'PointerEvent',
      pointerType: 'mouse',
    });
    cy.get('body').should(($body) => {
      expect($body.find('[role="tooltip"]').filter(':visible')).to.have.length(
        0
      );
    });

    const tooltips = [
      ['general', 'The project name, and the space and folder it belongs to'],
      [
        'homepage-card',
        'Shown wherever the project is listed: homepage, folders, spaces and pages',
      ],
      [
        'area',
        'Residents can filter projects by area on the All projects page. Choose where this project applies.',
      ],
      [
        'topics',
        'Residents can filter projects by topic on the All projects page.',
      ],
      ['project-page', 'The page participants see when they open the project'],
      ['methods', 'The ways participants take part, one after the other'],
    ];
    tooltips.forEach(([card, description]) => {
      // The tooltip opens after a hover delay, and closes when the pointer leaves.
      setupCard(card).trigger('pointerover', {
        eventConstructor: 'PointerEvent',
        pointerType: 'mouse',
      });
      cy.get('[role="tooltip"]')
        .filter(':visible')
        .should('contain', description);
      setupCard(card).trigger('pointerout', {
        eventConstructor: 'PointerEvent',
        pointerType: 'mouse',
      });
      cy.get('body').should(($body) => {
        expect(
          $body.find('[role="tooltip"]').filter(':visible')
        ).to.have.length(0);
      });
    });
    setupCard('topics').click();
    cy.get('[placeholder="Search tags"]').should('be.visible');
  });

  it('validates and autosaves the map position, even after retrying a failed save', () => {
    cy.apiCreatePhase({
      projectId,
      title: 'Map setup',
      startAt: '2026-01-01',
      participationMethod: 'ideation',
    }).then(({ body }) => {
      const path = `/admin/projects/${projectId}/phases/${body.data.id}/setup?project_backoffice_redesign&map_config=true`;
      let failNext = true;
      cy.intercept('PATCH', '**/web_api/v1/map_configs/*', (request) => {
        if (failNext) {
          failNext = false;
          request.reply({ statusCode: 503, body: {} });
        }
      }).as('updateMap');
      cy.visit(path.replace('&map_config=true', ''));
      cy.get('[data-review-card="views"]')
        .contains('button', 'Available views')
        .click();
      cy.contains('Displays ideas as pins').should('be.visible');
      cy.contains('a', 'Idea form').should('be.visible');
      cy.contains('button', 'Configure map').click();
      cy.contains('h2', 'Configure map').should('be.visible');

      const latitude = () => cy.get('input[aria-label="Default latitude"]');
      const zoom = () => cy.get('input[aria-label="Map zoom level"]');
      cy.contains('button', /^Save$/).should('not.exist');

      latitude().clear().type('12.5north');
      cy.contains('Enter valid coordinates').should('be.visible');
      cy.get('@updateMap.all').should('have.length', 0);
      zoom().clear().type('8.5');
      latitude().clear().type('12.5');
      cy.contains('Enter valid coordinates').should('be.visible');
      cy.get('@updateMap.all').should('have.length', 0);

      zoom().clear().type('8');
      cy.wait('@updateMap').its('response.statusCode').should('eq', 503);
      cy.contains('The map position could not be saved.').should('be.visible');
      cy.contains('button', 'Try again').click();
      cy.wait('@updateMap').its('response.statusCode').should('eq', 200);
      cy.contains('[role="status"]', /^Saved$/).should('be.visible');

      cy.visit(path);
      cy.contains('h2', 'Edit map').should('be.visible');
      latitude().should('have.value', '12.5');
      zoom().should('have.value', '8');
    });
  });

  it('opens the editor when the project preview is clicked', () => {
    cy.visit(
      `/admin/projects/${projectId}/project-page?project_backoffice_redesign`
    );

    cy.dataCy('e2e-project-page-preview')
      .find('iframe')
      .should('have.attr', 'tabindex', '-1')
      .and('have.css', 'pointer-events', 'none');
    cy.dataCy('e2e-edit-page-content').click(25, 25);
    cy.location('pathname').should(
      'include',
      `/admin/project-page-builder/projects/${projectId}`
    );
  });

  it('saves project edits before opening a participation method', () => {
    cy.visit(`/admin/projects/${projectId}?project_backoffice_redesign`);
    setupCard('homepage-card').click();
    cy.get('#homepage-card-description')
      .clear()
      .type('Saved before choosing a method');
    cy.intercept('PATCH', `**/web_api/v1/projects/${projectId}`).as(
      'saveProject'
    );
    // Without phases the participation panel starts closed: the card's first
    // press opens it, the next one adds a phase.
    setupCard('methods').click();
    cy.get('#e2e-setup-card-methods').should('contain', 'Add phase');
    setupCard('methods').click();
    cy.get('[role="dialog"]')
      .contains(/^Ideation$/)
      .click();
    cy.wait('@saveProject').its('response.statusCode').should('eq', 200);
    cy.dataCy('e2e-create-phase-modal').should('contain', 'Ideation setup');
    cy.contains('Unsaved changes').should('not.exist');
    cy.visit(`/admin/projects/${projectId}?project_backoffice_redesign`);
    setupCard('homepage-card').click();
    cy.get('#homepage-card-description').should(
      'have.value',
      'Saved before choosing a method'
    );
  });

  it('keeps project edits when saving before navigation fails', () => {
    cy.visit(`/admin/projects/${projectId}?project_backoffice_redesign`);
    setupCard('homepage-card').click();
    cy.get('#homepage-card-description').clear().type('Keep this draft');
    cy.intercept('PATCH', `**/web_api/v1/projects/${projectId}`, {
      statusCode: 422,
      body: { errors: { base: [{ error: 'invalid' }] } },
    }).as('failedSave');
    // Without phases the participation panel starts closed: the card's first
    // press opens it, the next one adds a phase.
    setupCard('methods').click();
    cy.get('#e2e-setup-card-methods').should('contain', 'Add phase');
    setupCard('methods').click();
    cy.get('[role="dialog"]')
      .contains(/^Ideation$/)
      .click();
    cy.wait('@failedSave');
    cy.get('[role="dialog"]').should('not.exist');
    cy.get('#homepage-card-description').should(
      'have.value',
      'Keep this draft'
    );
    cy.get('[role="alert"]').should('be.visible');
  });

  it('asks about unsaved phase edits before opening a new phase', () => {
    // The participation panel starts closed in windows up to 1440 px wide.
    cy.viewport(1600, 900);
    cy.apiCreatePhase({
      projectId,
      title: randomString(),
      startAt: '2026-01-01',
      endAt: '2026-01-31',
      participationMethod: 'ideation',
    }).then(({ body }) => {
      const phaseId = body.data.id;
      cy.intercept('PATCH', `**/web_api/v1/phases/${phaseId}`).as('savePhase');
      cy.visit(
        `/admin/projects/${projectId}/phases/${phaseId}/setup?project_backoffice_redesign`
      );
      cy.get('#phase-build-panel-title').clear().type('Unsaved title');
      cy.get('[aria-label="Add phase"]').first().click();
      cy.get('[role="dialog"]')
        .contains(/^Ideation$/)
        .click();
      cy.get('#create-phase-title').type('Next phase');
      cy.dataCy('e2e-create-phase').click();
      cy.contains('You have unsaved changes').should('be.visible');
      cy.get('@savePhase.all').should('have.length', 0);
      cy.location('pathname').should('include', `/phases/${phaseId}/setup`);
      cy.contains('[role="dialog"] button', 'Save changes').click();
      cy.wait('@savePhase').its('response.statusCode').should('eq', 200);
      cy.location('pathname').should('not.include', `/phases/${phaseId}/`);
      cy.get('#phase-build-panel-title').should('have.value', 'Next phase');
    });
  });

  it('omits event demographics without events and manages attachments in the modal', () => {
    cy.apiCreatePhase({
      projectId,
      title: randomString(),
      startAt: '2026-01-01',
      participationMethod: 'ideation',
    }).then(({ body }) => {
      cy.visit(
        `/admin/projects/${projectId}/phases/${body.data.id}/setup?project_backoffice_redesign`
      );
    });
    cy.contains('button', 'Collect demographic data').click();
    cy.get('[role="dialog"]')
      .should('contain', 'Submitting')
      .and('not.contain', 'Attending events');
    cy.get('[role="dialog"] [data-cy="e2e-modal-close-button"]').click();
    cy.contains('button', 'Attachments').click();
    cy.get('#e2e-file-upload-input').selectFile(
      'cypress/fixtures/example.pdf',
      { action: 'drag-drop' }
    );
    cy.get('[role="dialog"]').contains('example.pdf').should('be.visible');
    cy.get('[role="dialog"]').contains('button', 'Done').click();
    cy.get('[role="dialog"]').should('not.exist');
    cy.contains('button', 'Attachments').should('contain', '1 file').click();
    cy.get('[role="dialog"] [aria-label="Delete example.pdf"]').click();
    cy.get('[role="dialog"] [aria-label="Delete example.pdf"]').should(
      'not.exist'
    );
    cy.get('[role="dialog"]').contains('button', 'Done').click();
    cy.apiCreateEvent({
      projectId,
      title: 'Workshop',
      description: 'Workshop for participants',
      location: 'Town hall',
      startDate: new Date('2026-12-01T10:00:00Z'),
      endDate: new Date('2026-12-01T12:00:00Z'),
    });
    cy.reload();
    cy.contains('button', 'Collect demographic data').click();
    cy.get('[role="dialog"]').should('contain', 'Attending events');
  });

  it('saves custom demographics on an inherited phase action and reloads them', () => {
    cy.apiCreatePhase({
      projectId,
      title: randomString(),
      startAt: '2026-01-01',
      participationMethod: 'ideation',
    }).then(({ body }) => {
      const phaseId = body.data.id;
      cy.intercept('PATCH', `**/phases/${phaseId}/permissions/posting_idea`).as(
        'saveQuestions'
      );
      cy.visit(
        `/admin/projects/${projectId}/phases/${phaseId}/setup?project_backoffice_redesign`
      );
    });

    const customize = 'Customize which demographic questions should be asked';
    cy.contains('button', 'Collect demographic data').click();
    cy.get('[role="dialog"]').contains(customize).click();
    cy.get('[role="dialog"]').contains('button', 'Save').click();
    cy.wait('@saveQuestions').then(({ request, response }) => {
      expect(request.body.override_inherited).to.eq(true);
      expect(request.body.demographic_questions).to.be.an('array');
      expect(response?.statusCode).to.eq(200);
      expect(response?.body.data.attributes.inherited).to.eq(false);
    });
    cy.get('[role="dialog"]').should('not.exist');
    cy.reload();
    cy.contains('button', 'Collect demographic data').click();
    cy.get('[role="dialog"]')
      .contains('label', customize)
      .find('input')
      .should('be.checked');
  });

  it('puts survey demographics in the form builder before the end page', () => {
    cy.apiCreatePhase({
      projectId,
      title: randomString(),
      startAt: '2026-01-01',
      participationMethod: 'native_survey',
      nativeSurveyTitleMultiloc: { en: 'Feedback survey' },
      nativeSurveyButtonMultiloc: { en: 'Take the survey' },
    }).then(({ body }) => {
      const phaseId = body.data.id;
      // The form builder lists the demographic questions only when they are
      // asked in the survey itself.
      cy.apiSetPhasePermission({
        phaseId,
        action: 'posting_idea',
        permissionBody: { user_fields_in_form: true },
      });
      cy.visit(
        `/admin/projects/${projectId}/phases/${phaseId}/setup?project_backoffice_redesign`
      );
      cy.contains('button', 'Collect demographic data').should('not.exist');
      cy.visit(
        `/admin/projects/${projectId}/phases/${phaseId}/survey-form/edit?project_backoffice_redesign`
      );
      cy.contains('button', 'Demographic questions').click();
      cy.get('[role="dialog"]')
        .should('contain', 'Collect demographic data')
        .and('not.contain', 'Attending an event');
      cy.get('[role="dialog"] [data-cy="e2e-modal-close-button"]').click();
      cy.contains('button', 'Demographic questions').should('be.visible');
    });
  });

  it('shares reviewed cards after a fresh login without saving draft settings', () => {
    cy.apiCreatePhase({
      projectId,
      title: 'Saved phase title',
      startAt: '2026-01-01',
      participationMethod: 'ideation',
    }).then(({ body }) => {
      const path = `/admin/projects/${projectId}/phases/${body.data.id}/setup?project_backoffice_redesign`;
      cy.visit(path);
      cy.get('#phase-build-panel-title').clear().type('Unsaved title');
      cy.get('[data-review-card="input_term"]').should('contain', 'To review');
      cy.get('[data-review-card="input_term"]')
        .contains('What should an input be called?')
        .click();
      cy.press(Cypress.Keyboard.Keys.ESC);
      cy.get('[data-review-card="input_term"]').should('contain', 'Reviewed');
      cy.get('[data-review-card="sorting"]').contains('Sorting').click();
      cy.press(Cypress.Keyboard.Keys.ESC);
      cy.get('[data-review-card="sorting"]').should('contain', 'Reviewed');
      cy.clearLocalStorage();
      cy.clearCookies();
      cy.setConsentAndAdminLoginCookies();
      cy.reload();
      cy.get('[data-review-card="input_term"]').should('contain', 'Reviewed');
      cy.get('[data-review-card="sorting"]').should('contain', 'Reviewed');
      cy.get('#phase-build-panel-title').should(
        'have.value',
        'Saved phase title'
      );
    });
  });

  it('creates the last phase without an end date', () => {
    cy.intercept('POST', `**/web_api/v1/projects/${projectId}/phases`).as(
      'createOpenPhase'
    );
    cy.visit(
      `/admin/projects/${projectId}/phases/new?project_backoffice_redesign&participation_method=ideation`
    );
    cy.get('#create-phase-title').type('Open-ended phase');
    cy.get('[aria-label="Remove the end date"]').click();
    cy.dataCy('e2e-create-phase').click();
    cy.wait('@createOpenPhase').then(({ response }) => {
      expect(response?.statusCode).to.eq(201);
      expect(response?.body.data.attributes.end_at).to.eq(null);
      cy.location('pathname').should(
        'include',
        `/phases/${response?.body.data.id}/setup`
      );
    });
  });
  it('keeps the legacy setup when the redesign is disabled', () => {
    cy.intercept('GET', '**/web_api/v1/app_configuration**', (request) => {
      request.continue((response) => {
        response.body.data.attributes.settings.project_backoffice_redesign.enabled =
          false;
      });
    });
    cy.intercept('GET', '**/web_api/v1/users/me', (request) => {
      request.continue((response) => {
        const user = response.body.data.attributes;
        user.offered_early_access_features = {
          project_backoffice_redesign: 'general',
        };
        user.early_access_prompts_due = ['project_backoffice_redesign'];
        user.early_access_opt_ins = [];
      });
    });
    cy.apiCreatePhase({
      projectId,
      title: randomString(),
      startAt: '2026-01-01',
      participationMethod: 'ideation',
    }).then(({ body }) => {
      cy.visit(`/admin/projects/${projectId}/phases/${body.data.id}/setup`);
      cy.get('[role="dialog"]').contains('button', 'Not now').click();
      cy.contains('Edit Phase').should('be.visible');
      cy.get('[data-review-card]').should('not.exist');
      cy.contains('Upload attachments').scrollIntoView().should('be.visible');
      cy.contains('Emails and notifications').should('not.exist');
      cy.contains('button', 'Collect demographic data').should('not.exist');
      cy.dataCy('e2e-file-uploader-container')
        .contains('button', 'Select a file')
        .click();
      cy.get('[role="dialog"]').should('contain', 'Select file');
      cy.get('[role="dialog"]').contains('button', 'Done').should('not.exist');
    });
  });
});
