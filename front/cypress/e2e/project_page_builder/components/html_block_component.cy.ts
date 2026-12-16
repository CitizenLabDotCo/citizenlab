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

  // Folder description and custom page layouts store their root as a plain div.
  const divLayout = (html: string) => ({
    ROOT: node({
      type: 'div',
      nodes: ['HTML'],
      isCanvas: true,
      displayName: 'div',
    }),
    HTML: node({
      type: { resolvedName: 'HtmlBlockMultiloc' },
      props: { html: { en: html } },
      parent: 'ROOT',
      displayName: 'HtmlBlockMultiloc',
    }),
  });

  const textBefore = randomString();
  const textAfter = randomString();
  let projectId = '';
  let projectSlug = '';
  let folderId: string | undefined;
  let pageId: string | undefined;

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
          `<p>${textBefore} {{gv:participants}} {{gv:page.participants}} {{gv:project:${projectId}.ideas}} {{gv:unknown_figure}} ${textAfter}</p>`
        )
      );
    });
    // This project gets its own figures, so the text shows which scope each variable asked
    // for, and that it named the right project.
    cy.intercept('GET', '**/web_api/v1/impact_stats*', (request) => {
      const forProject =
        request.query.scope_type === 'project' &&
        request.query.scope_id === projectId;
      request.reply({
        body: {
          data: {
            type: 'impact_stats',
            attributes: {
              participants: forProject ? 7 : 42,
              ideas: forProject ? 5 : 99,
              inputs_by_status: {},
              calculated_at: '2026-12-14T10:00:00.000Z',
              refreshing: false,
            },
          },
        },
      });
    }).as('impactStats');
  });

  afterEach(() => {
    if (pageId) {
      cy.apiRemoveCustomPage(pageId);
      pageId = undefined;
    }
    cy.apiRemoveProject(projectId);
    if (folderId) {
      cy.apiRemoveFolder(folderId);
      folderId = undefined;
    }
  });

  it("shows the platform's, the page's and a named project's figures", () => {
    stubImpactStatsFeature(true);
    cy.visit(`/projects/${projectSlug}`);

    cy.get('.e2e-html-block').should(
      'contain.text',
      `${textBefore} 42 7 5 {{gv:unknown_figure}} ${textAfter}`
    );
  });

  it("shows the project's figures on its own page, opened by the page's address alone", () => {
    stubImpactStatsFeature(true);
    cy.apiCreateCustomPage(randomString(), projectId).then((response) => {
      const id = response.body.data.id;
      pageId = id;
      cy.apiUpdateCustomPageLayout(
        id,
        divLayout(`<p>${textBefore} {{gv:page.participants}} ${textAfter}</p>`)
      );
      cy.visit(`/pages/${response.body.data.attributes.slug}`);

      cy.get('.e2e-html-block').should(
        'contain.text',
        `${textBefore} 7 ${textAfter}`
      );
    });
  });

  it("shows the folder's figures on its page", () => {
    stubImpactStatsFeature(true);
    cy.apiCreateFolder({ title: randomString() }).then((response) => {
      const id = response.body.data.id;
      folderId = id;
      cy.intercept('GET', '**/web_api/v1/impact_stats*', (request) => {
        if (
          request.query.scope_type !== 'folder' ||
          request.query.scope_id !== id
        ) {
          return;
        }
        request.reply({
          body: {
            data: {
              type: 'impact_stats',
              attributes: {
                participants: 3,
                inputs_by_status: {},
                calculated_at: '2026-12-14T10:00:00.000Z',
                refreshing: false,
              },
            },
          },
        });
      });
      cy.apiUpdateFolderLayout(
        id,
        divLayout(`<p>${textBefore} {{gv:page.participants}} ${textAfter}</p>`)
      );
      cy.visit(`/folders/${response.body.data.attributes.slug}`);

      cy.get('.e2e-html-block').should(
        'contain.text',
        `${textBefore} 3 ${textAfter}`
      );
    });
  });

  it('still shows the block, without the figure, when Impact stats are off', () => {
    stubImpactStatsFeature(false);
    cy.visit(`/projects/${projectSlug}`);

    cy.get('.e2e-html-block')
      .should('contain.text', textBefore)
      .and('contain.text', textAfter)
      .and('not.contain.text', '{{gv:participants}}');

    cy.setAdminLoginCookie();
    cy.visit(`/admin/project-page-builder/projects/${projectId}`);
    cy.get('.e2e-html-block').click();
    cy.get('[data-cy="e2e-html-block-variables-off"]').should('be.visible');

    cy.get('[data-cy="e2e-html-block-variables-link"]').click();
    // The modal's content is taller than its scroll area, so check a line inside it.
    cy.get('[data-cy="e2e-html-block-variables-modal"]')
      .contains('{{gv:page.participants}}')
      .should('be.visible');
    cy.get('[data-cy="e2e-html-block-variables-modal"]').should(
      'contain.text',
      '{{gv:inputs_with_official_response}}'
    );
    // Checked last, so a request made late on either page is caught too.
    cy.get('@impactStats.all').should('have.length', 0);
  });
});
