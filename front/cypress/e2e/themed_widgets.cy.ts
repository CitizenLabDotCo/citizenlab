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

// A typed number needs no figures from the server, so the widget renders wherever it is stored.
const TYPED_STAT = {
  id: 'typed',
  source: 'typed',
  value: 2400,
  labelMultiloc: { en: 'Ideas and votes' },
};

const THEMED_WIDGETS = [
  { name: 'ThemedDivider', dataCy: 'e2e-themed-divider', props: {} },
  {
    name: 'ThemedImpactStats',
    dataCy: 'e2e-themed-impact-stats',
    props: { stats: [TYPED_STAT] },
  },
] as const;

type ThemedWidget = (typeof THEMED_WIDGETS)[number];

const contentNodes = (
  parent: string,
  text: string,
  widget: Pick<ThemedWidget, 'name' | 'props'> = THEMED_WIDGETS[0]
) => ({
  TEXT: node({
    type: { resolvedName: 'TextMultiloc' },
    props: { text: { en: `<p>${text}</p>` } },
    parent,
    displayName: 'TextMultiloc',
  }),
  THEMED_WIDGET: node({
    type: { resolvedName: widget.name },
    props: widget.props,
    parent,
    displayName: widget.name,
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
const divLayout = (
  text: string,
  widget?: Pick<ThemedWidget, 'name' | 'props'>
) => ({
  ROOT: node({
    type: 'div',
    nodes: ['TEXT', 'THEMED_WIDGET'],
    isCanvas: true,
    displayName: 'div',
  }),
  ...contentNodes('ROOT', text, widget),
});

// Root and body regions, as the custom page and project page builders store them.
const regionLayout = (
  root: string,
  body: string,
  text: string,
  widget?: Pick<ThemedWidget, 'name' | 'props'>
) => ({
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
  ...contentNodes('BODY', text, widget),
});

const projectLayout = (
  text: string,
  widget?: Pick<ThemedWidget, 'name' | 'props'>
) => regionLayout('ProjectPageRoot', 'ProjectPageBody', text, widget);

const customPageLayout = (
  text: string,
  widget?: Pick<ThemedWidget, 'name' | 'props'>
) => regionLayout('CustomPageRoot', 'CustomPageBody', text, widget);

const impactStats = (props: Record<string, unknown>) => ({
  name: 'ThemedImpactStats' as const,
  props,
});

// Changes the app configuration the front end receives, so no shared setting is changed and
// a failed test leaves nothing to restore.
const stubThemedWidgets = ({
  enabled = true,
  widgetTheme = 'friendly',
  spacesEnabled,
}: {
  enabled?: boolean;
  widgetTheme?: string;
  spacesEnabled?: boolean;
}) => {
  cy.intercept('GET', '**/web_api/v1/app_configuration', (request) => {
    request.continue((response) => {
      const settings = response.body.data.attributes.settings;
      settings.themed_widgets = {
        allowed: true,
        enabled,
        widget_theme: widgetTheme,
      };
      if (spacesEnabled !== undefined) {
        settings.spaces = { allowed: true, enabled: spacesEnabled };
      }
    });
  });
};

describe('Themed widgets', () => {
  const text = randomString();
  const folderTitle = randomString();
  let homepageLayout: Record<string, unknown> | undefined;
  let page: { id: string; slug: string } | undefined;
  let project: { id: string; slug: string } | undefined;
  let restrictedProject: { id: string } | undefined;
  let projectPage: { id: string; slug: string } | undefined;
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
      cy.apiCreateCustomPage(randomString(), project.id).then(
        (pageResponse) => {
          projectPage = {
            id: pageResponse.body.data.id,
            slug: pageResponse.body.data.attributes.slug,
          };
        }
      );
    });
    cy.apiCreateProject({ title: randomString(), visibleTo: 'admins' }).then(
      (response) => {
        restrictedProject = { id: response.body.data.id };
      }
    );
    cy.apiCreateFolder({ title: folderTitle }).then((response) => {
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
    if (projectPage) cy.apiRemoveCustomPage(projectPage.id);
    if (project) cy.apiRemoveProject(project.id);
    if (restrictedProject) cy.apiRemoveProject(restrictedProject.id);
    if (folder) cy.apiRemoveFolder(folder.id);
  });

  THEMED_WIDGETS.forEach((widget) => {
    describe(`${widget.name} in every public builder`, () => {
      // The homepage is one shared layout, so it is replaced here and restored in `after`.
      it('renders the homepage holding one', () => {
        cy.apiUpdateHomepageLayout({ craftjs_json: divLayout(text, widget) });
        cy.visit('/');
        cy.contains(text).should('be.visible');
        cy.get(`[data-cy="${widget.dataCy}"]`).should('be.visible');
      });

      it('renders a custom page holding one', () => {
        if (!page) throw new Error('custom page not created');

        cy.apiUpdateCustomPageLayout(page.id, customPageLayout(text, widget));
        cy.visit(`/pages/${page.slug}`);
        cy.contains(text).should('be.visible');
        cy.get(`[data-cy="${widget.dataCy}"]`).should('be.visible');
      });

      it('renders a project page holding one', () => {
        if (!project) throw new Error('project not created');

        cy.apiUpdateProjectPageLayout(project.id, projectLayout(text, widget));
        cy.visit(`/projects/${project.slug}`);
        cy.contains(text).should('be.visible');
        cy.get(`[data-cy="${widget.dataCy}"]`).should('be.visible');
      });

      it('renders a folder page holding one', () => {
        if (!folder) throw new Error('folder not created');

        cy.apiUpdateFolderLayout(folder.id, divLayout(text, widget));
        cy.visit(`/folders/${folder.slug}`);
        cy.contains(text).should('be.visible');
        cy.get(`[data-cy="${widget.dataCy}"]`).should('be.visible');
      });
    });
  });

  describe('Divider', () => {
    ['friendly', 'calm', 'civic'].forEach((widgetTheme) => {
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

  describe('Impact stats', () => {
    const LIVE_STAT = {
      id: 'live',
      source: 'live',
      figure: 'participants',
      labelMultiloc: { en: 'Participants' },
    };

    ['friendly', 'calm', 'civic'].forEach((widgetTheme) => {
      it(`renders in the ${widgetTheme} theme`, () => {
        if (!project) throw new Error('project not created');

        stubThemedWidgets({ widgetTheme });
        cy.apiUpdateProjectPageLayout(
          project.id,
          projectLayout(text, impactStats({ stats: [TYPED_STAT] }))
        );
        cy.visit(`/projects/${project.slug}`);
        cy.get(`[data-cy="e2e-themed-impact-stats-${widgetTheme}"]`)
          .should('be.visible')
          .and('contain', '2,400');
      });
    });

    it('is added from the toolbox, counts the project whose page it is on, and shows the colour picked', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(project.id, EMPTY_PROJECT_LAYOUT);
      cy.setAdminLoginCookie();
      cy.intercept('**/content_builder_layouts/project_page/upsert').as(
        'saveLayout'
      );
      cy.visit(`/admin/project-page-builder/projects/${project.id}`);
      cy.get('#e2e-draggable-themed-impact-stats').dragAndDrop(
        '#e2e-project-page-body',
        { position: 'inside' }
      );
      cy.get('#e2e-content-builder-settings').should(
        'contain',
        'The figures count this project.'
      );
      cy.get('#e2e-content-builder-settings fieldset')
        .contains('label', 'Dark')
        .click();
      cy.get('#e2e-content-builder-settings input[value="dark"]').should(
        'be.checked'
      );
      cy.get('#e2e-content-builder-topbar-save').click();
      cy.wait('@saveLayout');

      cy.clearCookies();
      cy.intercept('GET', '**/web_api/v1/impact_stats*').as('impactStats');
      cy.visit(`/projects/${project.slug}`);
      cy.wait('@impactStats')
        .its('request.url')
        .should('contain', 'scope_type=project')
        .and('contain', `scope_id=${project.id}`);
      cy.get('[data-cy="e2e-themed-impact-stats"]')
        .should('be.visible')
        // A default figure comes with a default sub-line.
        .and('contain', 'and counting');
      // Dark draws the panel in Primary Deep, which is always dark whatever the colour.
      cy.get('[data-cy="e2e-themed-impact-stats-friendly"] > div')
        .should('have.css', 'background-color')
        .then((background) => {
          const channels = String(background).match(/\d+/g)?.map(Number) ?? [];
          expect(Math.max(...channels.slice(0, 3))).to.be.lessThan(100);
        });
    });

    it('counts a folder picked on a custom page', () => {
      if (!page || !folder) throw new Error('page or folder not created');

      stubThemedWidgets({});
      cy.apiUpdateCustomPageLayout(
        page.id,
        customPageLayout(text, impactStats({ stats: [LIVE_STAT] }))
      );
      cy.setAdminLoginCookie();
      cy.intercept('**/content_builder_layouts/custom_page/upsert').as(
        'saveLayout'
      );
      cy.visit(`/admin/custom-page-builder/pages/${page.id}`);
      cy.get('[data-cy="e2e-themed-impact-stats"]').click();
      cy.get('label[for="impact-stats-scope-publication"]').click();
      cy.get('#project-select').type(folderTitle);
      cy.contains('[role="option"]', folderTitle).click();
      // Choosing the option already chosen keeps the folder.
      cy.get('label[for="impact-stats-scope-publication"]').click();
      cy.get('#e2e-content-builder-topbar-save').click();
      cy.wait('@saveLayout');

      cy.clearCookies();
      cy.intercept('GET', '**/web_api/v1/impact_stats*').as('impactStats');
      cy.visit(`/pages/${page.slug}`);
      cy.wait('@impactStats')
        .its('request.url')
        .should('contain', 'scope_type=folder')
        .and('contain', `scope_id=${folder.id}`);
      cy.get('[data-cy="e2e-themed-impact-stats"]').should('be.visible');
    });

    it("counts the project of a project's page, whichever address opens it", () => {
      if (!project || !projectPage) throw new Error('project page not created');

      stubThemedWidgets({});
      cy.apiUpdateCustomPageLayout(
        projectPage.id,
        customPageLayout(text, impactStats({ stats: [LIVE_STAT] }))
      );
      cy.intercept('GET', '**/web_api/v1/impact_stats*').as('impactStats');
      cy.visit(`/projects/${project.slug}/pages/${projectPage.slug}`);
      cy.wait('@impactStats')
        .its('request.url')
        .should('contain', `scope_id=${project.id}`);
      cy.visit(`/pages/${projectPage.slug}`);
      cy.wait('@impactStats')
        .its('request.url')
        .should('contain', `scope_id=${project.id}`);
    });

    it('keeps its figures when a refresh fails', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(
        project.id,
        projectLayout(text, impactStats({ stats: [LIVE_STAT] }))
      );
      let asks = 0;
      cy.intercept('GET', '**/web_api/v1/impact_stats*', (request) => {
        asks += 1;
        if (asks > 1) {
          request.reply({ statusCode: 500, body: {} });
          return;
        }
        // Figures being counted again, so the widget asks once more a little later.
        request.reply({
          data: {
            type: 'impact_stats',
            attributes: {
              participants: 12,
              inputs_by_status: {},
              calculated_at: new Date().toISOString(),
              refreshing: true,
            },
          },
        });
      }).as('impactStats');
      cy.visit(`/projects/${project.slug}`);
      cy.wait('@impactStats');
      cy.get('[data-cy="e2e-themed-impact-stats"]').should('contain', '12');
      // Both later asks fail; the second comes only after the first failure was handled.
      // Each comes 5 seconds after the last answer, so the waits allow longer.
      cy.wait('@impactStats', { timeout: 10000 })
        .its('response.statusCode')
        .should('eq', 500);
      cy.wait('@impactStats', { timeout: 10000 })
        .its('response.statusCode')
        .should('eq', 500);
      cy.get('[data-cy="e2e-themed-impact-stats"]').should('contain', '12');
    });

    it('is hidden from visitors when its scope is gone, and the builder says why', () => {
      if (!page) throw new Error('custom page not created');

      const goneScope = impactStats({
        scopeType: 'project',
        // No project has this id.
        scopeId: '00000000-0000-4000-8000-000000000000',
        stats: [LIVE_STAT],
      });
      stubThemedWidgets({});
      cy.intercept('GET', '**/web_api/v1/impact_stats*').as('impactStats');
      cy.apiUpdateCustomPageLayout(page.id, customPageLayout(text, goneScope));
      cy.visit(`/pages/${page.slug}`);
      cy.contains(text).should('be.visible');
      // The widget is not drawn until the answer is in, so wait for it first.
      cy.wait('@impactStats');
      cy.get('[data-cy="e2e-themed-impact-stats"]').should('not.exist');

      // The homepage has a viewer of its own, so it is checked too.
      cy.apiUpdateHomepageLayout({ craftjs_json: divLayout(text, goneScope) });
      cy.visit('/');
      cy.contains(text).should('be.visible');
      cy.wait('@impactStats');
      cy.get('[data-cy="e2e-themed-impact-stats"]').should('not.exist');
      cy.contains('can no longer be found').should('not.exist');

      cy.setAdminLoginCookie();
      cy.visit(`/admin/custom-page-builder/pages/${page.id}`);
      cy.contains('can no longer be found').should('be.visible');
    });

    it('tells the builder when not everyone can see its project', () => {
      if (!restrictedProject) throw new Error('project not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(
        restrictedProject.id,
        projectLayout(text, impactStats({ stats: [LIVE_STAT] }))
      );
      cy.setAdminLoginCookie();
      cy.visit(`/admin/project-page-builder/projects/${restrictedProject.id}`);
      cy.contains('only some people can see this project or folder').should(
        'be.visible'
      );
    });

    it('tells the builder when its project counts none of its figures', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(
        project.id,
        projectLayout(
          text,
          impactStats({
            stats: [{ ...LIVE_STAT, figure: 'projects_open' }],
          })
        )
      );
      cy.setAdminLoginCookie();
      cy.visit(`/admin/project-page-builder/projects/${project.id}`);
      cy.contains('Open and finished projects are not counted').should(
        'be.visible'
      );
    });

    it('tells the builder when spaces are turned off', () => {
      if (!page) throw new Error('page not created');

      stubThemedWidgets({ spacesEnabled: false });
      cy.apiUpdateCustomPageLayout(
        page.id,
        customPageLayout(
          text,
          impactStats({
            scopeType: 'space',
            scopeId: '6d5b7b9e-2f4a-4c51-9a8e-3f1c2d7e8a90',
            stats: [LIVE_STAT],
          })
        )
      );
      cy.setAdminLoginCookie();
      cy.visit(`/admin/custom-page-builder/pages/${page.id}`);
      cy.contains('Spaces are turned off').should('be.visible');
    });

    it('names a status count with no label after its status', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(
        project.id,
        projectLayout(
          text,
          impactStats({
            stats: [
              {
                id: 'status',
                source: 'live',
                figure: 'inputs_by_status',
                statusCode: 'proposed',
              },
            ],
          })
        )
      );
      cy.visit(`/projects/${project.slug}`);
      cy.get('[data-cy="e2e-themed-impact-stats-friendly"]')
        .should('be.visible')
        .and('not.contain', 'Inputs with a status');
    });
  });
});
