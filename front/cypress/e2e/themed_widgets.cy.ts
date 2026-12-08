import { randomString } from '../support/commands';

// A layout naming a widget its builder does not know fails to load, and the page shows an
// error instead of its content. So each public builder must know every themed widget before
// one can be stored anywhere. Most layouts here are seeded through the API, so those tests do not
// depend on how a widget gets added.

const node = (override: Record<string, unknown>) => ({
  nodes: [],
  props: {},
  custom: {},
  hidden: false,
  isCanvas: false,
  linkedNodes: {},
  ...override,
});

const contentNodes = (parent: string, text: string) => ({
  TEXT: node({
    type: { resolvedName: 'TextMultiloc' },
    props: { text: { en: `<p>${text}</p>` } },
    parent,
    displayName: 'TextMultiloc',
  }),
  THEMED_WIDGET: node({
    type: { resolvedName: 'ThemedDivider' },
    parent,
    displayName: 'ThemedDivider',
  }),
});

const EMPTY_PROJECT_LAYOUT = {
  ROOT: node({
    type: { resolvedName: 'ProjectPageRoot' },
    nodes: ['BODY'],
    custom: { region: true },
    isCanvas: true,
    displayName: 'ProjectPageRoot',
  }),
  BODY: node({
    type: { resolvedName: 'ProjectPageBody' },
    nodes: [],
    custom: { region: true },
    parent: 'ROOT',
    isCanvas: true,
    displayName: 'ProjectPageBody',
  }),
};

// Homepage and folder description layouts store their root as a plain div.
const divLayout = (text: string) => ({
  ROOT: node({
    type: 'div',
    nodes: ['TEXT', 'THEMED_WIDGET'],
    isCanvas: true,
    displayName: 'div',
  }),
  ...contentNodes('ROOT', text),
});

// Root and body regions, as the custom page and project page builders store them.
const regionLayout = (root: string, body: string, text: string) => ({
  ROOT: node({
    type: { resolvedName: root },
    nodes: ['BODY'],
    custom: { region: true },
    isCanvas: true,
    displayName: root,
  }),
  BODY: node({
    type: { resolvedName: body },
    nodes: ['TEXT', 'THEMED_WIDGET'],
    custom: { region: true },
    parent: 'ROOT',
    isCanvas: true,
    displayName: body,
  }),
  ...contentNodes('BODY', text),
});

const projectLayout = (text: string) =>
  regionLayout('ProjectPageRoot', 'ProjectPageBody', text);

// Changes the app configuration the front end receives, so no shared setting is changed and
// a failed test leaves nothing to restore.
const stubThemedWidgets = ({
  enabled = true,
  widgetTheme = 'editorial',
}: {
  enabled?: boolean;
  widgetTheme?: string;
}) => {
  cy.intercept('GET', '**/web_api/v1/app_configuration', (request) => {
    request.continue((response) => {
      response.body.data.attributes.settings.themed_widgets = {
        allowed: true,
        enabled,
        widget_theme: widgetTheme,
      };
    });
  });
};

describe('Themed widgets', () => {
  const text = randomString();
  let homepageLayout: Record<string, unknown> | undefined;
  let page: { id: string; slug: string } | undefined;
  let project: { id: string; slug: string } | undefined;
  let folder: { id: string; slug: string } | undefined;

  // Created once, so a retried test reuses them instead of leaving one behind per attempt.
  before(() => {
    cy.apiGetHomepageLayout().then((response) => {
      homepageLayout = response.body.data.attributes.craftjs_json;
    });
    cy.apiCreateCustomPage(randomString()).then((response) => {
      page = {
        id: response.body.data.id,
        slug: response.body.data.attributes.slug,
      };
    });
    cy.apiCreateProject({ title: randomString() }).then((response) => {
      project = {
        id: response.body.data.id,
        slug: response.body.data.attributes.slug,
      };
    });
    cy.apiCreateFolder({ title: randomString() }).then((response) => {
      folder = {
        id: response.body.data.id,
        slug: response.body.data.attributes.slug,
      };
    });
  });

  // In a hook, not at the end of each test, so a failed assertion cannot skip it.
  after(() => {
    if (homepageLayout) {
      cy.apiUpdateHomepageLayout({ craftjs_json: homepageLayout });
    }
    if (page) cy.apiRemoveCustomPage(page.id);
    if (project) cy.apiRemoveProject(project.id);
    if (folder) cy.apiRemoveFolder(folder.id);
  });

  describe('in every public builder', () => {
    // The homepage is one shared layout, so it is replaced here and restored in `after`.
    it('renders the homepage holding one', () => {
      cy.apiUpdateHomepageLayout({ craftjs_json: divLayout(text) });
      cy.visit('/');
      cy.contains(text).should('be.visible');
      cy.get('[data-cy="e2e-themed-divider"]').should('be.visible');
    });

    it('renders a custom page holding one', () => {
      if (!page) throw new Error('custom page not created');

      cy.apiUpdateCustomPageLayout(
        page.id,
        regionLayout('CustomPageRoot', 'CustomPageBody', text)
      );
      cy.visit(`/pages/${page.slug}`);
      cy.contains(text).should('be.visible');
      cy.get('[data-cy="e2e-themed-divider"]').should('be.visible');
    });

    it('renders a project page holding one', () => {
      if (!project) throw new Error('project not created');

      cy.apiUpdateProjectPageLayout(project.id, projectLayout(text));
      cy.visit(`/projects/${project.slug}`);
      cy.contains(text).should('be.visible');
      cy.get('[data-cy="e2e-themed-divider"]').should('be.visible');
    });

    it('renders a folder page holding one', () => {
      if (!folder) throw new Error('folder not created');

      cy.apiUpdateFolderLayout(folder.id, divLayout(text));
      cy.visit(`/folders/${folder.slug}`);
      cy.contains(text).should('be.visible');
      cy.get('[data-cy="e2e-themed-divider"]').should('be.visible');
    });
  });

  describe('Divider', () => {
    ['editorial', 'friendly', 'magazine'].forEach((widgetTheme) => {
      it(`renders in the ${widgetTheme} theme`, () => {
        if (!project) throw new Error('project not created');

        stubThemedWidgets({ widgetTheme });
        cy.apiUpdateProjectPageLayout(project.id, projectLayout(text));
        cy.visit(`/projects/${project.slug}`);
        cy.get(`[data-cy="e2e-themed-divider-${widgetTheme}"]`).should(
          'be.visible'
        );
      });
    });

    it('is added from the toolbox and shown on the published page', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(project.id, EMPTY_PROJECT_LAYOUT);
      cy.setAdminLoginCookie();
      cy.intercept('**/content_builder_layouts/project_page/upsert').as(
        'saveLayout'
      );
      cy.visit(`/admin/project-page-builder/projects/${project.id}`);
      cy.get('#e2e-draggable-themed-divider').dragAndDrop(
        '#e2e-project-page-body',
        {
          position: 'inside',
        }
      );
      cy.get('#e2e-content-builder-settings').should('contain', 'Divider');
      cy.get('#e2e-delete-button').should('exist');
      cy.get('#e2e-content-builder-topbar-save').click();
      cy.wait('@saveLayout');

      cy.clearCookies();
      cy.visit(`/projects/${project.slug}`);
      cy.get('[data-cy="e2e-themed-divider"]').should('be.visible');
    });

    it('is not offered when the feature is off, but a stored one still shows', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({ enabled: false });
      cy.apiUpdateProjectPageLayout(project.id, projectLayout(text));
      cy.setAdminLoginCookie();
      cy.visit(`/admin/project-page-builder/projects/${project.id}`);
      cy.get('#e2e-draggable-white-space').should('exist');
      cy.get('#e2e-draggable-themed-divider').should('not.exist');

      cy.clearCookies();
      cy.visit(`/projects/${project.slug}`);
      cy.get('[data-cy="e2e-themed-divider"]').should('be.visible');
    });
  });
});
