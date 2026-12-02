import { randomString } from '../support/commands';

// A layout naming a widget its builder does not know fails to load, and the page shows an
// error instead of its content. So each public builder must know LibraryBlock before one can
// be stored anywhere. Layouts are seeded through the API, so this does not depend on how a
// block gets added.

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
  LIBRARY_BLOCK: node({
    type: { resolvedName: 'LibraryBlock' },
    parent,
    displayName: 'LibraryBlock',
  }),
});

// Homepage and folder description layouts store their root as a plain div.
const divLayout = (text: string) => ({
  ROOT: node({
    type: 'div',
    nodes: ['TEXT', 'LIBRARY_BLOCK'],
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
    nodes: ['TEXT', 'LIBRARY_BLOCK'],
    custom: { region: true },
    parent: 'ROOT',
    isCanvas: true,
    displayName: body,
  }),
  ...contentNodes('BODY', text),
});

describe('Library block', () => {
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

  // The homepage is one shared layout, so it is replaced here and restored in `after`.
  it('renders the homepage holding one', () => {
    cy.apiUpdateHomepageLayout({ craftjs_json: divLayout(text) });
    cy.visit('/');
    cy.contains(text).should('be.visible');
  });

  it('renders a custom page holding one', () => {
    if (!page) throw new Error('custom page not created');

    cy.apiUpdateCustomPageLayout(
      page.id,
      regionLayout('CustomPageRoot', 'CustomPageBody', text)
    );
    cy.visit(`/pages/${page.slug}`);
    cy.contains(text).should('be.visible');
  });

  it('renders a project page holding one', () => {
    if (!project) throw new Error('project not created');

    cy.apiUpdateProjectPageLayout(
      project.id,
      regionLayout('ProjectPageRoot', 'ProjectPageBody', text)
    );
    cy.visit(`/projects/${project.slug}`);
    cy.contains(text).should('be.visible');
  });

  it('renders a folder page holding one', () => {
    if (!folder) throw new Error('folder not created');

    cy.apiUpdateFolderLayout(folder.id, divLayout(text));
    cy.visit(`/folders/${folder.slug}`);
    cy.contains(text).should('be.visible');
  });
});
