import React from 'react';

import { render, screen, userEvent, waitFor } from 'utils/testUtils/rtl';

import IdeationForm from './index';

// PageControlButtons enables Next once the bottom of the page is visible.
// jsdom has no layout, so the stub reports every element as visible.
class IntersectionObserverStub {
  constructor(private callback: IntersectionObserverCallback) {}
  observe(target: Element) {
    this.callback(
      [{ isIntersecting: true, target } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver
    );
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
(
  global as unknown as { IntersectionObserver: typeof IntersectionObserverStub }
).IntersectionObserver = IntersectionObserverStub;

jest.mock('api/me/useAuthUser', () => () => ({ data: undefined }));
jest.mock('api/ideas/useAddIdea', () => () => ({ mutateAsync: jest.fn() }));
jest.mock('api/ideas/useUpdateIdea', () => () => ({
  mutateAsync: jest.fn(),
}));
jest.mock('api/ideas/useIdeaById', () => () => ({ data: undefined }));
jest.mock('api/projects/useProjectById', () => () => ({
  data: { data: { id: 'project-1', attributes: { slug: 'my-project' } } },
}));

const phaseData = {
  id: 'phase-1',
  attributes: {
    title_multiloc: { en: 'My Phase' },
    participation_method: 'ideation',
    input_term: 'idea',
  },
};
jest.mock('api/phases/usePhase', () => () => ({ data: { data: phaseData } }));
jest.mock('api/phases/usePhases', () => () => ({
  data: { data: [phaseData] },
}));

jest.mock('utils/router', () => ({
  useLocation: () => ({ pathname: '/projects/my-project/ideas/new' }),
  useSearch: () => ({}),
}));
jest.mock('utils/permissions/rules/projectPermissions', () => ({
  canModerateProject: () => false,
}));

// The map modules load @arcgis/core, which jest can't transform.
jest.mock('components/CustomFieldsForm/Map/useEsriMapPage', () => () => ({
  mapConfig: null,
  mapLayers: [],
  draggableDivRef: { current: null },
  dragDividerRef: { current: null },
}));
jest.mock('components/CustomFieldsForm/Fields/MapField', () => () => null);
jest.mock('components/CustomFieldsForm/Map/PageEsriMap', () => () => null);
jest.mock('components/CustomFieldsForm/Map/PageEsriDivider', () => () => null);

const field = (attributes: Record<string, unknown>) => ({
  type: 'custom_field',
  description_multiloc: {},
  required: false,
  enabled: true,
  created_at: '',
  updated_at: '',
  logic: {},
  ...attributes,
});

const page = (id: string, ordering: number) =>
  field({
    id,
    key: id,
    input_type: 'page',
    title_multiloc: { en: id },
    ordering,
    page_layout: 'default',
    matrix_statements: [],
    options: [],
  });

const textQuestion = (id: string, title: string, ordering: number) =>
  field({
    id,
    key: id,
    input_type: 'text',
    title_multiloc: { en: title },
    required: true,
    ordering,
  });

let mockCustomFields: Record<string, unknown>[] = [];
jest.mock('api/custom_fields/useCustomFields', () => () => ({
  data: mockCustomFields,
}));

const renderForm = (firstPageQuestions: Record<string, unknown>[]) => {
  mockCustomFields = [
    page('page-1', 0),
    ...firstPageQuestions,
    page('page-2', 10),
    textQuestion('q-next', 'Next Page Question', 11),
    page('form_end', 12),
  ];
  render(
    <IdeationForm
      projectId="project-1"
      phaseId="phase-1"
      participationMethod="ideation"
    />
  );
};

describe('IdeationForm — going to an invalid answer', () => {
  beforeEach(() => {
    jest.mocked(Element.prototype.scrollIntoView).mockClear();
    jest.mocked(Element.prototype.scrollTo).mockClear();
  });

  it('goes to the first invalid question when Next fails, and only there', async () => {
    const user = userEvent.setup();
    renderForm([
      textQuestion('q1', 'Question One', 1),
      textQuestion('q2', 'Question Two', 2),
    ]);
    const firstInput = await screen.findByLabelText(/Question One/i);

    await user.click(screen.getByRole('button', { name: /next/i }));

    await waitFor(() => expect(firstInput).toHaveFocus());
    expect(screen.getAllByTestId('error-message')).toHaveLength(2);
    const firstError = document.querySelector(
      '[data-question-id="q1"] [data-testid="error-message"]'
    );
    // Neither the errors nor a scroll to the top compete with it.
    const scrolled = jest.mocked(Element.prototype.scrollIntoView).mock
      .contexts;
    expect(scrolled).not.toHaveLength(0);
    scrolled.forEach((element) => expect(element).toBe(firstError));
    expect(Element.prototype.scrollTo).not.toHaveBeenCalled();
  });

  it('focuses the text area of a rich text question, not its toolbar', async () => {
    const user = userEvent.setup();
    renderForm([
      field({
        id: 'q-body',
        key: 'body_multiloc',
        input_type: 'html_multiloc',
        title_multiloc: { en: 'Description' },
        required: true,
        ordering: 1,
      }),
    ]);
    const editor = await waitFor(() => {
      const element = document.querySelector('[contenteditable="true"]');
      expect(element).toBeInTheDocument();
      return element;
    });

    await user.click(screen.getByRole('button', { name: /next/i }));

    await waitFor(() => expect(editor).toHaveFocus());
  });

  it('opens the next page at the top', async () => {
    const user = userEvent.setup();
    renderForm([textQuestion('q1', 'Question One', 1)]);
    await user.type(await screen.findByLabelText(/Question One/i), 'An answer');

    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(
      await screen.findByLabelText(/Next Page Question/i)
    ).toBeInTheDocument();
    expect(Element.prototype.scrollTo).toHaveBeenCalledWith(0, 0);
  });
});
