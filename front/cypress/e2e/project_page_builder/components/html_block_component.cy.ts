import { randomString } from '../../../support/commands';

describe('Project description builder HtmlBlock component', () => {
  let projectId = '';
  let projectSlug = '';

  before(() => {
    cy.setAdminLoginCookie();
    cy.getAdminAuthUser().then((user) => {
      const projectTitle = randomString();
      const projectDescriptionPreview = randomString();
      const userId = user.body.data.id;

      cy.apiCreateProject({
        title: projectTitle,
        descriptionPreview: projectDescriptionPreview,
        publicationStatus: 'published',
        assigneeId: userId,
      }).then((project) => {
        projectId = project.body.data.id;
        projectSlug = projectTitle;
        cy.visit(`/admin/project-page-builder/projects/${projectId}`);
      });
    });
  });

  beforeEach(() => {
    cy.setAdminLoginCookie();
  });

  after(() => {
    cy.apiRemoveProject(projectId);
  });

  it('handles HtmlBlock component correctly', () => {
    cy.intercept('**/content_builder_layouts/project_page/upsert').as(
      'saveProjectDescriptionBuilder'
    );
    cy.get('#e2e-draggable-html-block').dragAndDrop('#e2e-project-page-body', {
      position: 'inside',
    });

    cy.get('div#e2e-content-builder-settings')
      .contains('HTML code')
      .should('be.visible');
    cy.get('div#e2e-content-builder-settings')
      .get('button.tooltip-icon')
      .click();
    cy.contains('Paste the HTML you want to display on your page').should(
      'be.visible'
    );
    cy.get('div.e2e-html-block').click();
    cy.get('#html-block-textarea-en').type('<p>Html paragraph</p>', {
      force: true,
    });

    cy.get('#e2e-content-builder-topbar-save').click();
    cy.wait('@saveProjectDescriptionBuilder');

    cy.visit(`/projects/${projectSlug}`);
    cy.contains('Html paragraph').should('be.visible');
  });

  it('deletes HtmlBlock component correctly', () => {
    cy.intercept('**/content_builder_layouts/project_page/upsert').as(
      'saveProjectDescriptionBuilder'
    );
    cy.visit(`/admin/project-page-builder/projects/${projectId}`);

    cy.get('.e2e-html-block').click();
    cy.get('#e2e-delete-button').click();
    cy.get('#e2e-content-builder-topbar-save').click();
    cy.wait('@saveProjectDescriptionBuilder');

    cy.visit(`/projects/${projectSlug}`);
    cy.contains('Html paragraph').should('not.exist');
  });
});

describe('HtmlBlock component with Impact stats variables', () => {
  const node = (override: Record<string, unknown>) => ({
    nodes: [],
    props: {},
    custom: {},
    hidden: false,
    isCanvas: false,
    linkedNodes: {},
    ...override,
  });

  const htmlBlockLayout = (html: string) => ({
    ROOT: node({
      type: { resolvedName: 'ProjectPageRoot' },
      nodes: ['BODY'],
      custom: { region: true },
      isCanvas: true,
      displayName: 'ProjectPageRoot',
    }),
    BODY: node({
      type: { resolvedName: 'ProjectPageBody' },
      nodes: ['HTML'],
      custom: { region: true },
      parent: 'ROOT',
      isCanvas: true,
      displayName: 'ProjectPageBody',
    }),
    HTML: node({
      type: { resolvedName: 'HtmlBlockMultiloc' },
      props: { html: { en: html } },
      parent: 'BODY',
      displayName: 'HtmlBlockMultiloc',
    }),
  });

  // Changes the app configuration the front end receives, so no shared setting is changed:
  // a local platform may not have the impact_stats key yet.
  const stubImpactStatsFeature = (enabled: boolean) => {
    cy.intercept('GET', '**/web_api/v1/app_configuration', (request) => {
      request.continue((response) => {
        response.body.data.attributes.settings.impact_stats = {
          allowed: true,
          enabled,
        };
      });
    });
  };

  const textBefore = randomString();
  const textAfter = randomString();
  let projectId = '';
  let projectSlug = '';

  beforeEach(() => {
    cy.apiCreateProject({
      title: randomString(),
      descriptionPreview: randomString(),
      publicationStatus: 'published',
    }).then((project) => {
      projectId = project.body.data.id;
      projectSlug = project.body.data.attributes.slug;
      cy.apiUpdateProjectPageLayout(
        projectId,
        htmlBlockLayout(
          `<p>${textBefore} {{gv:participants}} {{gv:unknown_figure}} ${textAfter}</p>`
        )
      );
    });
    cy.intercept('GET', '**/web_api/v1/impact_stats*', {
      body: {
        data: {
          type: 'impact_stats',
          attributes: {
            participants: 42,
            inputs_by_status: {},
            calculated_at: '2026-12-14T10:00:00.000Z',
            refreshing: false,
          },
        },
      },
    }).as('impactStats');
  });

  afterEach(() => {
    cy.apiRemoveProject(projectId);
  });

  it('shows the figure in place of its variable', () => {
    stubImpactStatsFeature(true);
    cy.visit(`/projects/${projectSlug}`);

    cy.get('.e2e-html-block').should(
      'contain.text',
      `${textBefore} 42 {{gv:unknown_figure}} ${textAfter}`
    );
  });

  it('still shows the block, without the figure, when Impact stats are off', () => {
    stubImpactStatsFeature(false);
    cy.visit(`/projects/${projectSlug}`);

    cy.get('.e2e-html-block')
      .should('contain.text', textBefore)
      .and('contain.text', textAfter)
      .and('not.contain.text', '{{gv:participants}}');
    cy.get('@impactStats.all').should('have.length', 0);

    cy.setAdminLoginCookie();
    cy.visit(`/admin/project-page-builder/projects/${projectId}`);
    cy.get('.e2e-html-block').click();
    cy.get('[data-cy="e2e-html-block-variables-off"]').should('be.visible');

    cy.get('[data-cy="e2e-html-block-variables-link"]').click();
    cy.get('[data-cy="e2e-html-block-variables-modal"]')
      .should('be.visible')
      .and('contain.text', '{{gv:inputs_with_official_response}}');
  });
});
