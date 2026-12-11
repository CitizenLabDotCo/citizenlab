import moment = require('moment');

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

const STATS = [{ figure: 'participants' }, { figure: 'ideas' }];

const STEPS = [
  { id: 'step-1', titleMultiloc: { en: 'You speak' } },
  { id: 'step-2', titleMultiloc: { en: 'We listen' } },
  { id: 'step-3', titleMultiloc: { en: 'The city acts' } },
];

const QUESTIONS = [
  {
    id: 'question-1',
    questionMultiloc: { en: 'Who can take part?' },
    answerMultiloc: { en: 'Everyone who lives here.' },
  },
  {
    id: 'question-2',
    questionMultiloc: { en: 'Do I need an account?' },
    answerMultiloc: { en: 'Only to post.' },
  },
];

const WAYS = [
  {
    id: 'way-1',
    titleMultiloc: { en: 'Share an idea' },
    url: 'https://example.org/ideas',
  },
  { id: 'way-2', titleMultiloc: { en: 'Map your street' } },
  { id: 'way-3', titleMultiloc: { en: 'Take a survey' } },
];

const AMBITIONS = [
  { id: 'ambition-1', titleMultiloc: { en: 'Carbon neutral' }, progress: 48 },
  { id: 'ambition-2', titleMultiloc: { en: 'Parks for all' }, progress: 140 },
  { id: 'ambition-3', titleMultiloc: { en: 'Safe routes' }, progress: '20' },
];

const PAIRS = [
  {
    id: 'pair-1',
    quoteMultiloc: { en: 'More benches, please.' },
    responseMultiloc: { en: 'Twenty benches installed.' },
  },
];

const THEMED_WIDGETS = [
  { name: 'ThemedDivider', dataCy: 'e2e-themed-divider', props: {} },
  {
    name: 'ThemedImpactStats',
    dataCy: 'e2e-themed-impact-stats',
    props: { stats: STATS },
  },
  {
    name: 'ThemedYouSaidWeDid',
    dataCy: 'e2e-themed-you-said-we-did',
    props: { pairs: PAIRS },
  },
  {
    name: 'ThemedHowItWorks',
    dataCy: 'e2e-themed-how-it-works',
    props: { steps: STEPS },
  },
  {
    name: 'ThemedFaq',
    dataCy: 'e2e-themed-faq',
    props: { questions: QUESTIONS },
  },
  {
    name: 'ThemedStoryOfTheMonth',
    dataCy: 'e2e-themed-story-of-the-month',
    props: { quoteMultiloc: { en: '“More shade, please.”' } },
  },
  {
    name: 'ThemedWaysToParticipate',
    dataCy: 'e2e-themed-ways-to-participate',
    props: { ways: WAYS },
  },
  {
    name: 'ThemedCityAmbitions',
    dataCy: 'e2e-themed-city-ambitions',
    props: { ambitions: AMBITIONS },
  },
  {
    name: 'ThemedLeaderLetter',
    dataCy: 'e2e-themed-leader-letter',
    props: { image: null, letterMultiloc: { en: 'Write to us.' } },
  },
  {
    name: 'ThemedLeaderPortrait',
    dataCy: 'e2e-themed-leader-portrait',
    props: { image: null, quoteMultiloc: { en: 'Thank you for showing up.' } },
  },
] as const;

// Any widget a layout here holds: the themed ones, or one they are checked against.
type LayoutWidget = { name: string; props: Record<string, unknown> };

const widgetKey = (index: number) => `WIDGET_${index}`;

// A text, so a test can tell the page loaded, then the widgets.
const contentNodes = (
  parent: string,
  text: string,
  widgets: readonly LayoutWidget[]
) => ({
  TEXT: node({
    type: { resolvedName: 'TextMultiloc' },
    props: { text: { en: `<p>${text}</p>` } },
    parent,
    displayName: 'TextMultiloc',
  }),
  ...widgets.reduce<Record<string, unknown>>(
    (nodes, widget, index) => ({
      ...nodes,
      [widgetKey(index)]: node({
        type: { resolvedName: widget.name },
        props: widget.props,
        parent,
        displayName: widget.name,
      }),
    }),
    {}
  ),
});

const childKeys = (widgets: readonly LayoutWidget[]) => [
  'TEXT',
  ...widgets.map((_widget, index) => widgetKey(index)),
];

const asList = (widgets: LayoutWidget | readonly LayoutWidget[]) =>
  'name' in widgets ? [widgets] : widgets;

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
  widget: LayoutWidget | readonly LayoutWidget[] = THEMED_WIDGETS[0]
) => {
  const widgets = asList(widget);
  return {
    ROOT: node({
      type: 'div',
      nodes: childKeys(widgets),
      isCanvas: true,
      displayName: 'div',
    }),
    ...contentNodes('ROOT', text, widgets),
  };
};

// Root and body regions, as the custom page and project page builders store them.
const regionLayout = (
  root: string,
  body: string,
  text: string,
  widget: LayoutWidget | readonly LayoutWidget[] = THEMED_WIDGETS[0]
) => {
  const widgets = asList(widget);
  return {
    ROOT: node({
      type: { resolvedName: root },
      nodes: ['BODY'],
      custom: { region: true },
      isCanvas: true,
      displayName: root,
    }),
    BODY: node({
      type: { resolvedName: body },
      nodes: childKeys(widgets),
      custom: { region: true },
      parent: 'ROOT',
      isCanvas: true,
      displayName: body,
    }),
    ...contentNodes('BODY', text, widgets),
  };
};

const projectLayout = (
  text: string,
  widget?: LayoutWidget | readonly LayoutWidget[]
) => regionLayout('ProjectPageRoot', 'ProjectPageBody', text, widget);

const customPageLayout = (
  text: string,
  widget?: LayoutWidget | readonly LayoutWidget[]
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
}: {
  enabled?: boolean;
  widgetTheme?: string;
}) => {
  cy.intercept('GET', '**/web_api/v1/app_configuration', (request) => {
    request.continue((response) => {
      const settings = response.body.data.attributes.settings;
      settings.themed_widgets = {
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
  let projectPage: { id: string; slug: string } | undefined;
  let folder: { id: string; slug: string } | undefined;
  // Open to participation, one until a set date and one with no end date.
  let openProject:
    | { id: string; slug: string; title: string; phaseId: string }
    | undefined;
  let openEndedProject: { id: string; slug: string; title: string } | undefined;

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
    cy.apiCreateFolder({ title: randomString() }).then((response) => {
      folder = {
        id: response.body.data.id,
        slug: response.body.data.attributes.slug,
      };
    });
    const openTitle = randomString();
    cy.apiCreateProject({ title: openTitle }).then((response) => {
      const id = response.body.data.id;
      const slug = response.body.data.attributes.slug;
      cy.apiCreatePhase({
        projectId: id,
        title: randomString(),
        startAt: moment().subtract(1, 'month').format('DD/MM/YYYY'),
        endAt: moment().add(10, 'days').format('DD/MM/YYYY'),
        participationMethod: 'ideation',
        canPost: true,
      }).then((phase) => {
        openProject = {
          id,
          slug,
          title: openTitle,
          phaseId: phase.body.data.id,
        };
      });
    });
    const openEndedTitle = randomString();
    cy.apiCreateProject({ title: openEndedTitle }).then((response) => {
      const id = response.body.data.id;
      const slug = response.body.data.attributes.slug;
      cy.apiCreatePhase({
        projectId: id,
        title: randomString(),
        startAt: moment().subtract(1, 'month').format('DD/MM/YYYY'),
        participationMethod: 'ideation',
        canPost: true,
      }).then(() => {
        openEndedProject = { id, slug, title: openEndedTitle };
      });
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
    if (folder) cy.apiRemoveFolder(folder.id);
    if (openProject) cy.apiRemoveProject(openProject.id);
    if (openEndedProject) cy.apiRemoveProject(openEndedProject.id);
  });

  describe('every themed widget in every public builder', () => {
    // Closing soon is picked a project of its own, so it does not depend on the platform's.
    const everyWidget = () => {
      if (!openProject) throw new Error('open project not created');
      return [
        ...THEMED_WIDGETS,
        {
          name: 'ThemedClosingSoon',
          dataCy: 'e2e-themed-closing-soon',
          props: { projectId: openProject.id },
        },
      ];
    };
    const showsEveryWidget = () =>
      everyWidget().forEach(({ dataCy }) =>
        cy.get(`[data-cy="${dataCy}"]`).should('be.visible')
      );

    // The homepage is one shared layout, so it is replaced here and restored in `after`.
    it('renders the homepage holding them', () => {
      cy.apiUpdateHomepageLayout({
        craftjs_json: divLayout(text, everyWidget()),
      });
      cy.visit('/');
      cy.contains(text).should('be.visible');
      showsEveryWidget();
    });

    it('renders a custom page holding them', () => {
      if (!page) throw new Error('custom page not created');

      cy.apiUpdateCustomPageLayout(
        page.id,
        customPageLayout(text, everyWidget())
      );
      cy.visit(`/pages/${page.slug}`);
      cy.contains(text).should('be.visible');
      showsEveryWidget();
    });

    it('renders a project page holding them', () => {
      if (!project) throw new Error('project not created');

      cy.apiUpdateProjectPageLayout(
        project.id,
        projectLayout(text, everyWidget())
      );
      cy.visit(`/projects/${project.slug}`);
      cy.contains(text).should('be.visible');
      showsEveryWidget();
    });

    it('renders a folder page holding them', () => {
      if (!folder) throw new Error('folder not created');

      cy.apiUpdateFolderLayout(folder.id, divLayout(text, everyWidget()));
      cy.visit(`/folders/${folder.slug}`);
      cy.contains(text).should('be.visible');
      showsEveryWidget();
    });
  });

  // Widgets that read the page's project: a project's static page opens at two addresses.
  it("finds the project of a project's static page, whichever address opens it", () => {
    if (!project || !projectPage) throw new Error('project page not created');

    cy.apiUpdateCustomPageLayout(
      projectPage.id,
      customPageLayout(text, {
        name: 'EventsList',
        props: { source: 'currentProject' },
      })
    );
    cy.intercept('GET', '**/web_api/v1/events*').as('events');
    cy.visit(`/projects/${project.slug}/pages/${projectPage.slug}`);
    cy.wait('@events').its('request.url').should('contain', project.id);
    cy.visit(`/pages/${projectPage.slug}`);
    cy.wait('@events').its('request.url').should('contain', project.id);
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
      figure: 'participants',
      labelMultiloc: { en: 'Participants' },
    };

    // Figures as the platform would count them, so a test does not depend on its data.
    const stubFigures = (participants: number) =>
      cy.intercept('GET', '**/web_api/v1/impact_stats*', {
        data: {
          type: 'impact_stats',
          attributes: {
            participants,
            ideas: 1286,
            inputs_by_status: {},
            calculated_at: new Date().toISOString(),
            refreshing: false,
          },
        },
      });

    ['friendly', 'calm', 'civic'].forEach((widgetTheme) => {
      it(`renders in the ${widgetTheme} theme`, () => {
        if (!project) throw new Error('project not created');

        stubThemedWidgets({ widgetTheme });
        stubFigures(2400);
        cy.apiUpdateProjectPageLayout(
          project.id,
          projectLayout(text, impactStats({ stats: STATS }))
        );
        cy.visit(`/projects/${project.slug}`);
        cy.get(`[data-cy="e2e-themed-impact-stats-${widgetTheme}"]`)
          .should('be.visible')
          .and('contain', '2,400');
      });
    });

    it('is added from the toolbox, counts the whole platform, and shows the colour picked', () => {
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
      cy.get('#e2e-content-builder-settings fieldset')
        .contains('label', 'Dark')
        .click();
      cy.get('#e2e-content-builder-settings input[value="dark"]').should(
        'be.checked'
      );
      // Four figures are ticked by default, so another can only be ticked once one is cleared.
      cy.get('[data-cy="e2e-impact-stats-metric-comments"] input').should(
        'be.disabled'
      );
      cy.get('[data-cy="e2e-impact-stats-metric-ideas"] label').click();
      cy.get('[data-cy="e2e-impact-stats-metric-comments"] label').click();
      cy.get('[data-cy="e2e-impact-stats-metric-comments"] input').should(
        'be.checked'
      );
      cy.get('#e2e-content-builder-topbar-save').click();
      cy.wait('@saveLayout');

      cy.clearCookies();
      cy.intercept('GET', '**/web_api/v1/impact_stats*').as('impactStats');
      cy.visit(`/projects/${project.slug}`);
      cy.wait('@impactStats')
        .its('request.url')
        // Even on a project's page.
        .should('contain', 'scope_type=platform')
        .and('not.contain', 'scope_id');
      cy.get('[data-cy="e2e-themed-impact-stats"]')
        .should('be.visible')
        // A default figure comes with a default sub-line.
        .and('contain', 'and counting')
        .and('contain', 'Comments')
        .and('not.contain', 'Ideas');
      // Dark draws the panel in Primary Deep, which is always dark whatever the colour.
      cy.get('[data-cy="e2e-themed-impact-stats-friendly"] > div')
        .should('have.css', 'background-color')
        .then((background) => {
          const channels = String(background).match(/\d+/g)?.map(Number) ?? [];
          expect(Math.max(...channels.slice(0, 3))).to.be.lessThan(100);
        });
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

    it('is hidden from visitors when its figures fail to load, and the builder says why', () => {
      if (!page) throw new Error('custom page not created');

      const stats = impactStats({ stats: [LIVE_STAT] });
      stubThemedWidgets({});
      cy.intercept('GET', '**/web_api/v1/impact_stats*', {
        statusCode: 500,
        body: {},
      }).as('impactStats');
      cy.apiUpdateCustomPageLayout(page.id, customPageLayout(text, stats));
      cy.visit(`/pages/${page.slug}`);
      cy.contains(text).should('be.visible');
      // The widget is not drawn until the answer is in, so wait for it first.
      cy.wait('@impactStats');
      cy.get('[data-cy="e2e-themed-impact-stats"]').should('not.exist');

      // The homepage has a viewer of its own, so it is checked too.
      cy.apiUpdateHomepageLayout({ craftjs_json: divLayout(text, stats) });
      cy.visit('/');
      cy.contains(text).should('be.visible');
      cy.wait('@impactStats');
      cy.get('[data-cy="e2e-themed-impact-stats"]').should('not.exist');
      cy.contains('could not be loaded').should('not.exist');

      cy.setAdminLoginCookie();
      cy.visit(`/admin/custom-page-builder/pages/${page.id}`);
      cy.contains('could not be loaded').should('be.visible');
    });
  });

  describe('You said, we did', () => {
    const youSaid = {
      name: 'ThemedYouSaidWeDid',
      props: {
        titleMultiloc: { en: 'You said,' },
        titleHighlightMultiloc: { en: 'we did' },
        pairs: PAIRS,
      },
    };

    ['friendly', 'calm', 'civic'].forEach((widgetTheme) => {
      it(`renders in the ${widgetTheme} theme`, () => {
        if (!project) throw new Error('project not created');

        stubThemedWidgets({ widgetTheme });
        cy.apiUpdateProjectPageLayout(project.id, projectLayout(text, youSaid));
        cy.visit(`/projects/${project.slug}`);
        cy.get(`[data-cy="e2e-themed-you-said-we-did-${widgetTheme}"]`)
          .should('be.visible')
          .and('contain', 'More benches, please.')
          .and('contain', 'Twenty benches installed.');
      });
    });

    it('is added from the toolbox, its pairs edited, and shown on the published page', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(project.id, EMPTY_PROJECT_LAYOUT);
      cy.setAdminLoginCookie();
      cy.intercept('**/content_builder_layouts/project_page/upsert').as(
        'saveLayout'
      );
      cy.visit(`/admin/project-page-builder/projects/${project.id}`);
      cy.get('#e2e-draggable-themed-you-said-we-did').dragAndDrop(
        '#e2e-project-page-body',
        { position: 'inside' }
      );
      cy.get('#e2e-content-builder-settings').within(() => {
        cy.contains('3 of at most 4.').should('exist');
        // The panel's header is sticky: scroll the buttons to the middle, not under it.
        cy.contains('button', 'Remove Pair 1').click({
          scrollBehavior: 'center',
        });
        cy.contains('2 of at most 4.').should('exist');
        cy.contains('button', 'Add a pair').click({ scrollBehavior: 'center' });
        cy.contains('3 of at most 4.').should('exist');
        cy.get('input[id*="-quote"]')
          .last()
          .type('Light the path, please.', { scrollBehavior: 'center' });
      });
      cy.get('#e2e-content-builder-topbar-save').click();
      cy.wait('@saveLayout');

      cy.clearCookies();
      cy.visit(`/projects/${project.slug}`);
      cy.get('[data-cy="e2e-themed-you-said-we-did"]')
        .should('be.visible')
        .and('contain', 'Light the path, please.')
        .and('contain', 'The city responded')
        // The first prefilled pair was removed.
        .and('not.contain', 'shaded places');
    });
  });

  describe('How it works', () => {
    const howItWorks = {
      name: 'ThemedHowItWorks',
      props: { titleMultiloc: { en: 'From your idea' }, steps: STEPS },
    };

    ['friendly', 'calm', 'civic'].forEach((widgetTheme) => {
      it(`renders its three steps in the ${widgetTheme} theme`, () => {
        if (!project) throw new Error('project not created');

        stubThemedWidgets({ widgetTheme });
        cy.apiUpdateProjectPageLayout(
          project.id,
          projectLayout(text, howItWorks)
        );
        cy.visit(`/projects/${project.slug}`);
        cy.get(`[data-cy="e2e-themed-how-it-works-${widgetTheme}"]`)
          .should('be.visible')
          .find('ol > li')
          .should('have.length', 3)
          .last()
          .should('contain', 'The city acts');
      });
    });
  });

  describe('FAQ', () => {
    const faq = {
      name: 'ThemedFaq',
      props: { titleMultiloc: { en: 'Good to know' }, questions: QUESTIONS },
    };

    ['friendly', 'calm', 'civic'].forEach((widgetTheme) => {
      it(`renders its questions closed in the ${widgetTheme} theme`, () => {
        if (!project) throw new Error('project not created');

        stubThemedWidgets({ widgetTheme });
        cy.apiUpdateProjectPageLayout(project.id, projectLayout(text, faq));
        cy.visit(`/projects/${project.slug}`);
        cy.get(`[data-cy="e2e-themed-faq-${widgetTheme}"]`)
          .should('be.visible')
          .find('details')
          .should('have.length', 2)
          .and('not.have.attr', 'open');
      });
    });

    it('opens and closes an answer from the keyboard', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(project.id, projectLayout(text, faq));
      cy.visit(`/projects/${project.slug}`);
      // Native key presses go to the focused frame: click in the page first. cy.focus()
      // does not count a <summary> as focusable, though the browser does.
      cy.contains(text).click();
      cy.contains('summary', 'Who can take part?').then(($summary) =>
        $summary[0].focus()
      );
      // A native key press: the browser, not a script, opens a <details>.
      cy.press(Cypress.Keyboard.Keys.SPACE);
      cy.contains('details', 'Who can take part?').should('have.attr', 'open');
      cy.press(Cypress.Keyboard.Keys.SPACE);
      cy.contains('details', 'Who can take part?').should(
        'not.have.attr',
        'open'
      );
    });

    it('reorders its questions by dragging a row by its handle', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(project.id, projectLayout(text, faq));
      cy.setAdminLoginCookie();
      cy.intercept('**/content_builder_layouts/project_page/upsert').as(
        'saveLayout'
      );
      cy.visit(`/admin/project-page-builder/projects/${project.id}`);
      // The widget is inert in the editor; the click bubbles to its node, which selects it.
      cy.get('[data-cy="e2e-themed-faq"]').click({ force: true });

      cy.get('#e2e-content-builder-settings').within(() => {
        cy.get('.sortablerow-draghandle').should('have.length', 2);
        // react-dnd listens for HTML5 drag events: drag the first row below the second.
        const dataTransfer = new DataTransfer();
        cy.get('.sortablerow-draghandle')
          .first()
          .trigger('dragstart', { dataTransfer, scrollBehavior: 'center' });
        cy.get('.sortablerow-draghandle')
          .last()
          .then(($handle) => {
            const { left, bottom } = $handle[0].getBoundingClientRect();
            const point = { clientX: left + 4, clientY: bottom - 2 };
            cy.wrap($handle)
              .trigger('dragenter', { dataTransfer, ...point })
              .trigger('dragover', { dataTransfer, ...point })
              .trigger('drop', { dataTransfer, ...point });
          });
        cy.get('.sortablerow-draghandle')
          .first()
          .trigger('dragend', { dataTransfer, force: true });
      });
      cy.get('#e2e-content-builder-topbar-save').click();
      cy.wait('@saveLayout');

      cy.clearCookies();
      cy.visit(`/projects/${project.slug}`);
      cy.get('[data-cy="e2e-themed-faq"] summary')
        .first()
        .should('contain', 'Do I need an account?');
    });
  });

  describe('Story of the month', () => {
    const story = (linkUrl: string) => ({
      name: 'ThemedStoryOfTheMonth',
      props: {
        quoteMultiloc: { en: '“More shade, please.”' },
        changeMultiloc: { en: 'Forty trees planted.' },
        linkLabelMultiloc: { en: 'Read the report' },
        linkUrl,
      },
    });

    ['friendly', 'calm', 'civic'].forEach((widgetTheme) => {
      it(`renders in the ${widgetTheme} theme, its button opening a page of the platform in place`, () => {
        if (!project) throw new Error('project not created');

        stubThemedWidgets({ widgetTheme });
        cy.apiUpdateProjectPageLayout(
          project.id,
          projectLayout(
            text,
            story(`${Cypress.config().baseUrl}/en/projects/${project.slug}`)
          )
        );
        cy.visit(`/projects/${project.slug}`);
        cy.get(`[data-cy="e2e-themed-story-of-the-month-${widgetTheme}"]`)
          .should('be.visible')
          .and('contain', 'More shade, please.')
          .and('contain', 'Forty trees planted.')
          .contains('a', 'Read the report')
          .should('have.attr', 'href', `/en/projects/${project.slug}`)
          .and('not.have.attr', 'target');
      });
    });

    it('draws no button for an unsafe stored link', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(
        project.id,
        projectLayout(text, story('javascript:alert(1)//https://example.org'))
      );
      cy.visit(`/projects/${project.slug}`);
      cy.get('[data-cy="e2e-themed-story-of-the-month"]')
        .should('contain', 'Forty trees planted.')
        .and('not.contain', 'Read the report');
    });
  });

  describe('Ways to participate', () => {
    const waysWidget = {
      name: 'ThemedWaysToParticipate',
      props: { titleMultiloc: { en: 'Ways in' }, ways: WAYS },
    };

    ['friendly', 'calm', 'civic'].forEach((widgetTheme) => {
      it(`renders its ways in the ${widgetTheme} theme, a way with an address as a link`, () => {
        if (!project) throw new Error('project not created');

        stubThemedWidgets({ widgetTheme });
        cy.apiUpdateProjectPageLayout(
          project.id,
          projectLayout(text, waysWidget)
        );
        cy.visit(`/projects/${project.slug}`);
        cy.get(`[data-cy="e2e-themed-ways-to-participate-${widgetTheme}"]`)
          .should('be.visible')
          .within(() => {
            cy.get('li').should('have.length', 3);
            cy.contains('a', 'Share an idea')
              .should('have.attr', 'href', 'https://example.org/ideas')
              .and('have.attr', 'target', '_blank');
            cy.contains('a', 'Map your street').should('not.exist');
            cy.contains('h3', 'Map your street').should('be.visible');
          });
      });
    });

    it('keeps Save off while any of its links is invalid', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(project.id, EMPTY_PROJECT_LAYOUT);
      cy.setAdminLoginCookie();
      cy.intercept('**/content_builder_layouts/project_page/upsert').as(
        'saveLayout'
      );
      cy.visit(`/admin/project-page-builder/projects/${project.id}`);
      cy.get('#e2e-draggable-themed-ways-to-participate').dragAndDrop(
        '#e2e-project-page-body',
        { position: 'inside' }
      );
      const save = () =>
        cy.get('#e2e-content-builder-topbar-save').find('button');
      const link = (index: number) =>
        cy.get('#e2e-content-builder-settings input[id$="-link"]').eq(index);

      link(0).type('javascript:alert(1)', { scrollBehavior: 'center' }).blur();
      link(1).type('www.example.org', { scrollBehavior: 'center' }).blur();
      save().should('have.attr', 'aria-disabled', 'true');

      // Fixing one link leaves the other's error in place.
      link(0)
        .clear({ scrollBehavior: 'center' })
        .type('https://example.org/a')
        .blur();
      save().should('have.attr', 'aria-disabled', 'true');

      link(1)
        .clear({ scrollBehavior: 'center' })
        .type('https://example.org/b')
        .blur();
      save().should('not.have.attr', 'aria-disabled', 'true');
      cy.get('#e2e-content-builder-topbar-save').click();
      cy.wait('@saveLayout');

      cy.visit(`/projects/${project.slug}`);
      cy.contains('a', 'Map your neighbourhood').should(
        'have.attr',
        'href',
        'https://example.org/b'
      );
    });
  });

  describe('City ambitions', () => {
    const ambitions = {
      name: 'ThemedCityAmbitions',
      props: {
        titleMultiloc: { en: 'What the city promised' },
        ambitions: AMBITIONS,
      },
    };

    ['friendly', 'calm', 'civic'].forEach((widgetTheme) => {
      it(`renders its commitments in the ${widgetTheme} theme, progress clamped to 100`, () => {
        if (!project) throw new Error('project not created');

        stubThemedWidgets({ widgetTheme });
        cy.apiUpdateProjectPageLayout(
          project.id,
          projectLayout(text, ambitions)
        );
        cy.visit(`/projects/${project.slug}`);
        cy.get(`[data-cy="e2e-themed-city-ambitions-${widgetTheme}"]`)
          .should('be.visible')
          .within(() => {
            cy.get('li').should('have.length', 3);
            cy.contains('li', 'Carbon neutral').should('contain', '48%');
            cy.contains('li', 'Parks for all').should('contain', '100%');
            cy.contains('li', 'Safe routes').should('contain', '20%');
          });
      });
    });
  });

  describe('Leader letter', () => {
    const letter = {
      name: 'ThemedLeaderLetter',
      props: {
        image: null,
        letterMultiloc: { en: 'The best ideas come from you.' },
        secondParagraphMultiloc: { en: 'It all gets read.' },
        nameMultiloc: { en: 'Eleanor Hayes' },
      },
    };

    ['friendly', 'calm', 'civic'].forEach((widgetTheme) => {
      it(`renders in the ${widgetTheme} theme, with no photo until one is uploaded`, () => {
        if (!project) throw new Error('project not created');

        stubThemedWidgets({ widgetTheme });
        cy.apiUpdateProjectPageLayout(project.id, projectLayout(text, letter));
        cy.visit(`/projects/${project.slug}`);
        cy.get(`[data-cy="e2e-themed-leader-letter-${widgetTheme}"]`)
          .should('be.visible')
          .and('contain', 'The best ideas come from you.')
          .and('contain', 'It all gets read.')
          .and('contain', 'Eleanor Hayes')
          .find('img')
          .should('not.exist');
      });
    });

    it('is added from the toolbox, takes a photo with its description, and shows it published', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(project.id, EMPTY_PROJECT_LAYOUT);
      cy.setAdminLoginCookie();
      cy.intercept('**/content_builder_layouts/project_page/upsert').as(
        'saveLayout'
      );
      cy.visit(`/admin/project-page-builder/projects/${project.id}`);
      cy.get('#e2e-draggable-themed-leader-letter').dragAndDrop(
        '#e2e-project-page-body',
        { position: 'inside' }
      );
      cy.get('#e2e-content-builder-settings').within(() => {
        cy.get('input[type="file"]').attachFile('icon.png');
        cy.contains('button', 'Remove image').should('exist');
        cy.get('input[id*="-alt"]')
          .first()
          .type('The mayor in the square', { scrollBehavior: 'center' });
      });
      // Save waits for the upload to finish.
      cy.get('#e2e-content-builder-topbar-save')
        .find('button')
        .should('not.have.attr', 'aria-disabled', 'true');
      cy.get('#e2e-content-builder-topbar-save').click();
      cy.wait('@saveLayout');

      cy.clearCookies();
      cy.visit(`/projects/${project.slug}`);
      cy.get('[data-cy="e2e-themed-leader-letter"] img')
        .should('have.attr', 'alt', 'The mayor in the square')
        .and(($img) => {
          expect(($img[0] as HTMLImageElement).naturalWidth).to.be.greaterThan(
            0
          );
        });
    });
  });

  describe('Leader portrait', () => {
    ['friendly', 'calm', 'civic'].forEach((widgetTheme) => {
      it(`renders in the ${widgetTheme} theme, with its button only for a safe link`, () => {
        if (!project) throw new Error('project not created');

        const portrait = (linkUrl: string) => ({
          name: 'ThemedLeaderPortrait',
          props: {
            image: null,
            quoteMultiloc: { en: 'Thank you for showing up.' },
            nameMultiloc: { en: 'Eleanor Hayes' },
            roleMultiloc: { en: 'Mayor' },
            linkLabelMultiloc: { en: 'See what neighbours say' },
            linkUrl,
          },
        });

        stubThemedWidgets({ widgetTheme });
        cy.apiUpdateProjectPageLayout(
          project.id,
          projectLayout(text, [
            portrait('https://example.org/say'),
            portrait('javascript:alert(1)'),
          ])
        );
        cy.visit(`/projects/${project.slug}`);
        cy.get(`[data-cy="e2e-themed-leader-portrait-${widgetTheme}"]`)
          .should('have.length', 2)
          .first()
          .should('contain', 'Thank you for showing up.')
          .and('contain', 'Eleanor Hayes')
          .and('contain', 'Mayor')
          .find('a')
          .should('have.attr', 'href', 'https://example.org/say');
        cy.get(`[data-cy="e2e-themed-leader-portrait-${widgetTheme}"]`)
          .last()
          .find('a')
          .should('not.exist');
      });
    });
  });

  describe('Closing soon', () => {
    const closingSoon = (props: Record<string, unknown>) => ({
      name: 'ThemedClosingSoon',
      props: {
        labelMultiloc: { en: 'Notice' },
        textMultiloc: { en: 'Pin your suggestions.' },
        ...props,
      },
    });
    const widget = '[data-cy="e2e-themed-closing-soon"]';

    ['friendly', 'calm', 'civic'].forEach((widgetTheme) => {
      it(`renders the picked project in the ${widgetTheme} theme, with its time left and call to action`, () => {
        if (!project || !openProject) throw new Error('projects not created');

        stubThemedWidgets({ widgetTheme });
        cy.apiUpdateProjectPageLayout(
          project.id,
          projectLayout(text, closingSoon({ projectId: openProject.id }))
        );
        cy.visit(`/projects/${project.slug}`);
        cy.get(`[data-cy="e2e-themed-closing-soon-${widgetTheme}"]`)
          .should('be.visible')
          .and('contain', openProject.title)
          .and('contain', 'Notice')
          .and('contain', 'Pin your suggestions.')
          .and('contain', 'days left')
          .find('a')
          // The project's own call to action, which depends on what the visitor may do.
          .should('not.be.empty')
          .and('have.attr', 'href')
          .and('match', new RegExp(`/projects/${openProject.slug}$`));
      });
    });

    it('shows no time left for a phase without an end date', () => {
      if (!project || !openEndedProject)
        throw new Error('projects not created');

      stubThemedWidgets({});
      cy.apiUpdateProjectPageLayout(
        project.id,
        projectLayout(
          text,
          closingSoon({
            projectId: openEndedProject.id,
            buttonLabelMultiloc: { en: 'Have your say' },
          })
        )
      );
      cy.visit(`/projects/${project.slug}`);
      cy.get(widget)
        .should('contain', openEndedProject.title)
        .and('contain', 'Notice')
        .and('contain', 'Have your say')
        .and('not.contain', 'left');
    });

    it('shows the soonest closing open project when none is picked', () => {
      if (!project || !openProject) throw new Error('projects not created');
      const { id, slug, title, phaseId } = openProject;

      stubThemedWidgets({});
      cy.intercept('GET', '**/projects/with_active_participatory_phase*', {
        body: {
          data: [
            {
              id,
              type: 'project',
              attributes: {
                title_multiloc: { en: title },
                slug,
                participation_status: 'active',
              },
              relationships: {
                highlighted_phase: { data: { id: phaseId, type: 'phase' } },
                project_images: { data: [] },
              },
            },
          ],
          links: { self: 'x?page[number]=1', next: null },
        },
      });
      cy.apiUpdateProjectPageLayout(
        project.id,
        projectLayout(text, closingSoon({}))
      );
      cy.visit(`/projects/${project.slug}`);
      cy.get(widget).should('contain', title);
    });

    it('is hidden from residents when no project is open, and the builder says why', () => {
      if (!project) throw new Error('project not created');

      stubThemedWidgets({});
      cy.intercept('GET', '**/projects/with_active_participatory_phase*', {
        body: { data: [], links: { self: 'x?page[number]=1', next: null } },
      });
      cy.apiUpdateProjectPageLayout(
        project.id,
        projectLayout(text, closingSoon({}))
      );
      cy.visit(`/projects/${project.slug}`);
      cy.contains(text).should('be.visible');
      cy.get(widget).should('not.exist');

      cy.setAdminLoginCookie();
      cy.visit(`/admin/project-page-builder/projects/${project.id}`);
      cy.get(widget)
        .should('contain', 'Closing soon is hidden')
        .and('contain', 'No project is open right now');
    });
  });
});
