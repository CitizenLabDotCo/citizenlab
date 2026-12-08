import React from 'react';

import { trackEventByName } from 'utils/analytics';
import { render, screen, userEvent, waitFor } from 'utils/testUtils/rtl';

import { SEARCHABLE_OPTION_COUNT } from '../constants';

import SurveyForm from './index';

// PageControlButtons uses IntersectionObserver to enable the Next/Submit
// button once the bottom of the page is visible. jsdom has no layout, so we
// stub IntersectionObserver to fire `isIntersecting: true` immediately when an
// element is observed — otherwise the Next button stays disabled forever.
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

const mockAddIdea = jest.fn(() =>
  Promise.resolve({ data: { id: 'new-idea-id' } })
);
const mockUpdateIdea = jest.fn();

// Anonymous user (permitted_by: 'everyone' flow)
jest.mock('api/me/useAuthUser', () => () => ({ data: undefined }));

jest.mock('utils/analytics', () => ({
  ...jest.requireActual('utils/analytics'),
  trackEventByName: jest.fn(),
}));

// No server-side draft for anonymous users — intermediate page submits no-op
let mockDraftIdeaQuery: {
  data?: { data: { id?: string } };
  isLoading: boolean;
  isSuccess: boolean;
  isPlaceholderData: boolean;
  dataUpdatedAt: number;
} = {
  data: undefined,
  isLoading: false,
  isSuccess: true,
  isPlaceholderData: false,
  dataUpdatedAt: 1,
};
jest.mock('api/ideas/useDraftIdeaByPhaseId', () => ({
  __esModule: true,
  default: () => mockDraftIdeaQuery,
  clearDraftIdea: () => undefined,
}));

jest.mock('api/ideas/useAddIdea', () => () => ({ mutateAsync: mockAddIdea }));
jest.mock('api/ideas/useUpdateIdea', () => () => ({
  mutateAsync: mockUpdateIdea,
}));
jest.mock('api/ideas/useIdeaById', () => () => ({ data: undefined }));

jest.mock('api/projects/useProjectById', () => () => ({
  data: { data: { id: 'project-1', attributes: { slug: 'my-project' } } },
}));

const phaseData = {
  id: 'phase-1',
  attributes: {
    title_multiloc: { en: 'My Phase' },
    participation_method: 'native_survey',
    user_fields_in_form_enabled: false,
    input_term: 'idea',
  },
};
jest.mock('api/phases/usePhase', () => () => ({ data: { data: phaseData } }));
jest.mock('api/phases/usePhases', () => () => ({
  data: { data: [phaseData] },
}));

const customFields = [
  {
    id: 'page-1',
    type: 'custom_field',
    key: 'page_1',
    input_type: 'page',
    title_multiloc: { en: 'Page 1' },
    description_multiloc: {},
    required: false,
    enabled: true,
    ordering: 0,
    created_at: '',
    updated_at: '',
    logic: {},
    page_layout: 'default',
    matrix_statements: [],
    options: [],
  },
  {
    id: 'q1',
    type: 'custom_field',
    key: 'question_one',
    input_type: 'text',
    title_multiloc: { en: 'Question One' },
    description_multiloc: {},
    required: true,
    enabled: true,
    ordering: 1,
    created_at: '',
    updated_at: '',
    logic: { rules: [] },
  },
  {
    id: 'page-2',
    type: 'custom_field',
    key: 'page_2',
    input_type: 'page',
    title_multiloc: { en: 'Page 2' },
    description_multiloc: {},
    required: false,
    enabled: true,
    ordering: 2,
    created_at: '',
    updated_at: '',
    logic: {},
    page_layout: 'default',
    matrix_statements: [],
    options: [],
  },
  {
    id: 'q2',
    type: 'custom_field',
    key: 'question_two',
    input_type: 'text',
    title_multiloc: { en: 'Question Two' },
    description_multiloc: {},
    required: true,
    enabled: true,
    ordering: 3,
    created_at: '',
    updated_at: '',
    logic: { rules: [] },
  },
  {
    id: 'page-end',
    type: 'custom_field',
    key: 'form_end',
    input_type: 'page',
    title_multiloc: { en: 'Thank you' },
    description_multiloc: {},
    required: false,
    enabled: true,
    ordering: 4,
    created_at: '',
    updated_at: '',
    logic: {},
    page_layout: 'default',
    matrix_statements: [],
    options: [],
  },
];

let mockCustomFieldsQuery: { data?: typeof customFields; isLoading: boolean } =
  {
    data: customFields,
    isLoading: false,
  };

jest.mock(
  'api/custom_fields/useCustomFields',
  () => () => mockCustomFieldsQuery
);

jest.mock('utils/router', () => ({
  useLocation: () => ({ pathname: '/projects/my-project/survey' }),
  useSearch: () => ({}),
}));

jest.mock('utils/permissions/rules/projectPermissions', () => ({
  canModerateProject: () => false,
}));

// The Esri-map hook would otherwise pull in map_config API hooks we don't care
// about for this test.
jest.mock('components/CustomFieldsForm/Map/useEsriMapPage', () => () => ({
  mapConfig: null,
  mapLayers: [],
  draggableDivRef: { current: null },
  dragDividerRef: { current: null },
}));

// CustomFields statically imports MapField, which loads @arcgis/core (lit-html
// ESM that jest can't transform). The survey under test has no map pages, so
// stub MapField and the map-page chrome to break the import chain.
jest.mock('components/CustomFieldsForm/Fields/MapField', () => () => null);
jest.mock('components/CustomFieldsForm/Map/PageEsriMap', () => () => null);
jest.mock('components/CustomFieldsForm/Map/PageEsriDivider', () => () => null);

describe('SurveyForm — anonymous multi-page persistence', () => {
  beforeEach(() => {
    mockAddIdea.mockClear();
    mockUpdateIdea.mockClear();
    mockCustomFieldsQuery = { data: customFields, isLoading: false };
  });

  // A select question carries its options in the custom_fields response, so a
  // question with thousands of them leaves the form blank for seconds.
  it('shows a spinner while the questions are still loading', () => {
    mockCustomFieldsQuery = { data: undefined, isLoading: true };

    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );

    expect(screen.getByTestId('spinner')).toBeInTheDocument();
    expect(screen.queryByText(/Question One/i)).not.toBeInTheDocument();
  });

  // Regression test for the bug introduced by adding `key={currentPageIndex}`
  // to <SurveyPage> in SurveyForm/index.tsx (commit 04585b1e00f, PR #13965).
  //
  // For anonymous users, SurveyForm.onSubmit returns early on every page that
  // is not the final submit page, so nothing is persisted server-side between
  // pages. Before the key was added, the React Hook Form instance inside
  // SurveyPage persisted across page transitions, so the accumulated form
  // values were all sent in the final addIdea POST. After the key was added,
  // SurveyPage unmounts and remounts on every page change, destroying the
  // form state. Every answer from a non-final page is silently lost.
  //
  // This test must FAIL while that regression is present and PASS once the
  // anonymous-flow persistence is restored (e.g. by hoisting form values into
  // SurveyForm so they survive the remount).
  it('sends page 1 answers in the final addIdea payload', async () => {
    const user = userEvent.setup();

    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );

    // Page 1 — fill in the required question
    const q1 = await screen.findByLabelText(/Question One/i);
    await user.type(q1, 'page-1-answer');

    // Advance to page 2. For anonymous users this triggers no save.
    await user.click(screen.getByRole('button', { name: /next/i }));

    // Page 2 — fill in the required question.
    const q2 = await screen.findByLabelText(/Question Two/i);
    await user.type(q2, 'page-2-answer');

    // Submit. The next page is the end page → isSubmitPage is true →
    // addIdea is called with the full form payload.
    await user.click(screen.getByRole('button', { name: /submit/i }));

    await waitFor(() => expect(mockAddIdea).toHaveBeenCalledTimes(1));

    // The bug: addIdea is called with only `question_two` because the
    // page-1 form state was destroyed by the page-transition remount.
    expect(mockAddIdea).toHaveBeenCalledWith(
      expect.objectContaining({
        phaseId: 'phase-1',
        requestBody: expect.objectContaining({
          question_one: 'page-1-answer',
          question_two: 'page-2-answer',
        }),
      })
    );
  });

  const renderWithDropdown = (inputType: string) => {
    mockCustomFieldsQuery = {
      data: [
        customFields[0],
        {
          ...customFields[1],
          input_type: inputType,
          required: false,
          dropdown_layout: true,
          options: Array.from(
            { length: SEARCHABLE_OPTION_COUNT },
            (_, index) => ({
              id: `option-${index}`,
              key: `option_${index + 1}`,
              title_multiloc: { en: `Option ${index + 1}` },
            })
          ),
        },
        ...customFields.slice(2),
      ] as typeof customFields,
      isLoading: false,
    };

    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );
  };

  // A dropdown's search box is a text input, and the form submits the page on
  // Enter in a text input. Enter has to reach the dropdown only.
  it.each(['select', 'multiselect'])(
    'does not advance the page when Enter picks an option in a %s dropdown',
    async (inputType) => {
      const user = userEvent.setup();
      renderWithDropdown(inputType);

      await user.click(screen.getByRole('combobox'));
      await user.keyboard('{Enter}');

      expect(screen.getByRole('combobox')).toBeInTheDocument();
      expect(screen.queryByText(/Question Two/i)).not.toBeInTheDocument();
    }
  );

  // A search that matches nothing leaves the dropdown with no option to pick,
  // so it does nothing with the Enter it is given.
  it.each(['select', 'multiselect'])(
    'does not advance the page when a %s dropdown search matches nothing',
    async (inputType) => {
      const user = userEvent.setup();
      renderWithDropdown(inputType);

      await user.click(screen.getByRole('combobox'));
      await user.keyboard('no such option{Enter}');

      expect(screen.getByRole('combobox')).toBeInTheDocument();
      expect(screen.queryByText(/Question Two/i)).not.toBeInTheDocument();
    }
  );

  // The yup resolver leaves out keys whose value is undefined, so an answer the
  // user cleared is missing from what handleSubmit hands to onSubmit. Merging
  // that into the values accumulated so far brings the old answer back.
  it('keeps an answer cleared after leaving the page and coming back', async () => {
    const user = userEvent.setup();
    mockCustomFieldsQuery = {
      data: [
        customFields[0],
        {
          ...customFields[1],
          input_type: 'linear_scale',
          required: false,
          maximum: 5,
        },
        ...customFields.slice(2),
      ] as typeof customFields,
      isLoading: false,
    };

    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );

    // Answer, then leave the page and come back, so that the answer is part of
    // the values the form carries between pages.
    await user.click(await screen.findByRole('radio', { name: '3' }));
    await user.click(screen.getByRole('button', { name: /next/i }));
    await user.click(await screen.findByRole('button', { name: /previous/i }));
    expect(await screen.findByRole('radio', { name: '3' })).toHaveAttribute(
      'aria-checked',
      'true'
    );

    // Clear the answer and make the same round trip.
    await user.click(screen.getByRole('radio', { name: '3' }));
    await user.click(screen.getByRole('button', { name: /next/i }));
    await user.click(await screen.findByRole('button', { name: /previous/i }));

    expect(await screen.findByRole('radio', { name: '3' })).toHaveAttribute(
      'aria-checked',
      'false'
    );
  });
});

describe('SurveyForm — image choice over-selection', () => {
  beforeEach(() => {
    mockCustomFieldsQuery = { data: customFields, isLoading: false };
  });

  // The maximum is only enforced by validation, and the error is rendered after
  // the tile grid. After Next, the respondent has to be able to see what is
  // wrong. Any fix is fine: blocking the extra selection, putting the error
  // above the grid, or scrolling or focusing to the error on a failed submit.
  it('lets the respondent see why Next did not continue', async () => {
    const user = userEvent.setup();
    mockCustomFieldsQuery = {
      data: [
        customFields[0],
        {
          ...customFields[1],
          input_type: 'multiselect_image',
          required: false,
          maximum_select_count: 2,
          options: ['a', 'b', 'c', 'd'].map((key) => ({
            id: `option-${key}`,
            key,
            title_multiloc: { en: `Option ${key}` },
          })),
        },
        ...customFields.slice(2),
      ] as typeof customFields,
      isLoading: false,
    };

    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );

    const checkboxes = await screen.findAllByRole('checkbox');
    await user.click(checkboxes[0]);
    await user.click(checkboxes[1]);
    await user.click(checkboxes[2]);

    // Selecting past the maximum is blocked: nothing is wrong to show.
    const selectedCount = checkboxes.filter(
      (checkbox) => checkbox instanceof HTMLInputElement && checkbox.checked
    ).length;
    if (selectedCount <= 2) return;

    // Let the validation of the selection settle. Only what happens after Next
    // counts, because Next scrolls the page back to the top.
    await screen.findByTestId('error-message');
    jest.mocked(Element.prototype.scrollIntoView).mockClear();
    await user.click(screen.getByRole('button', { name: /next/i }));

    // The over-selection is still there, so Next must not have moved on.
    expect(screen.queryByText(/Question Two/i)).not.toBeInTheDocument();
    const error = screen.getByTestId('error-message');

    const errorIsAboveGrid = !!(
      checkboxes[0].compareDocumentPosition(error) &
      Node.DOCUMENT_POSITION_PRECEDING
    );
    const scrolledToError = jest
      .mocked(Element.prototype.scrollIntoView)
      .mock.contexts.some(
        (element) =>
          element instanceof Node &&
          (element.contains(error) || error.contains(element))
      );
    const focusedOnErrorOrField =
      error.contains(document.activeElement) ||
      checkboxes.some((checkbox) => checkbox === document.activeElement);

    expect(errorIsAboveGrid || scrolledToError || focusedOnErrorOrField).toBe(
      true
    );
  });
});

describe('SurveyForm — scrolling to an invalid answer', () => {
  const renderWithImageQuestion = (maximum: number) => {
    mockCustomFieldsQuery = {
      data: [
        customFields[0],
        {
          ...customFields[1],
          id: 'q-text',
          key: 'question_text',
          title_multiloc: { en: 'Text Question' },
          required: false,
        },
        {
          ...customFields[1],
          id: 'q-image',
          key: 'question_image',
          input_type: 'multiselect_image',
          required: false,
          maximum_select_count: maximum,
          options: ['a', 'b', 'c'].map((key) => ({
            id: `option-${key}`,
            key,
            title_multiloc: { en: `Option ${key}` },
          })),
        },
        ...customFields.slice(2),
      ] as typeof customFields,
      isLoading: false,
    };

    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );
  };

  // Scrolling to the whole question could leave an error below a tall grid
  // out of sight, so the scroll has to target the error element.
  const expectScrolledToError = () => {
    const error = screen.getByTestId('error-message');
    expect(
      jest
        .mocked(Element.prototype.scrollIntoView)
        .mock.contexts.some((element) => element === error)
    ).toBe(true);
    expect(screen.queryByText(/Question Two/i)).not.toBeInTheDocument();
  };

  const overSelect = async (user: ReturnType<typeof userEvent.setup>) => {
    const checkboxes = await screen.findAllByRole('checkbox');
    await user.click(checkboxes[0]);
    await user.click(checkboxes[1]);
    await screen.findByTestId('error-message');
    jest.mocked(Element.prototype.scrollIntoView).mockClear();
  };

  it('scrolls to the error when Next fails validation', async () => {
    const user = userEvent.setup();
    renderWithImageQuestion(1);
    await overSelect(user);

    await user.click(screen.getByRole('button', { name: /next/i }));

    expectScrolledToError();
  });

  it('scrolls to the error when Enter in a text question fails validation', async () => {
    const user = userEvent.setup();
    renderWithImageQuestion(1);
    await overSelect(user);

    await user.type(screen.getByLabelText(/Text Question/i), '{Enter}');

    expectScrolledToError();
  });

  it.each(['select', 'multiselect'])(
    'scrolls to the empty Other text of a %s question when Next fails',
    async (inputType) => {
      const user = userEvent.setup();
      mockCustomFieldsQuery = {
        data: [
          customFields[0],
          {
            ...customFields[1],
            input_type: inputType,
            required: false,
            options: ['a', 'other'].map((key) => ({
              id: `option-${key}`,
              key,
              title_multiloc: { en: `Option ${key}` },
            })),
          },
          ...customFields.slice(2),
        ] as typeof customFields,
        isLoading: false,
      };
      render(
        <SurveyForm
          projectId="project-1"
          phaseId="phase-1"
          participationMethod="native_survey"
        />
      );

      await user.click(await screen.findByLabelText('Option other'));
      await user.click(await screen.findByRole('textbox'));
      await user.tab();
      await screen.findByTestId('error-message');
      jest.mocked(Element.prototype.scrollIntoView).mockClear();

      await user.click(screen.getByRole('button', { name: /next/i }));

      expectScrolledToError();
    }
  );

  it('scrolls to the question when an error only appears on submit', async () => {
    const user = userEvent.setup();
    mockCustomFieldsQuery = { data: customFields, isLoading: false };
    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );
    await screen.findByLabelText(/Question One/i);
    jest.mocked(Element.prototype.scrollIntoView).mockClear();

    await user.click(screen.getByRole('button', { name: /next/i }));

    const questionEl = document.querySelector('[data-question-id="q1"]');
    expect(
      jest
        .mocked(Element.prototype.scrollIntoView)
        .mock.contexts.some((element) => element === questionEl)
    ).toBe(true);
    expect(screen.queryByText(/Question Two/i)).not.toBeInTheDocument();
  });

  it('still moves on when the selection is within the maximum', async () => {
    const user = userEvent.setup();
    renderWithImageQuestion(2);
    const checkboxes = await screen.findAllByRole('checkbox');
    await user.click(checkboxes[0]);
    await user.click(checkboxes[1]);

    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(await screen.findByText(/Question Two/i)).toBeInTheDocument();
  });
});

describe('SurveyForm — survey_started', () => {
  beforeEach(() => {
    jest.mocked(trackEventByName).mockClear();
    mockCustomFieldsQuery = { data: customFields, isLoading: false };
  });

  it('tracks the start once, even when the draft refetches', () => {
    mockDraftIdeaQuery = {
      data: { data: {} },
      isLoading: false,
      isSuccess: true,
      isPlaceholderData: false,
      dataUpdatedAt: 1,
    };

    const { rerender } = render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );

    mockDraftIdeaQuery = { ...mockDraftIdeaQuery, dataUpdatedAt: 2 };
    rerender(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );

    expect(trackEventByName).toHaveBeenCalledTimes(1);
    expect(trackEventByName).toHaveBeenCalledWith('survey_started', {
      project_id: 'project-1',
      phase_id: 'phase-1',
      participation_method: 'native_survey',
      resumed: false,
    });
  });

  it('marks the start as resumed when a saved draft exists', () => {
    mockDraftIdeaQuery = {
      data: { data: { id: 'draft-1' } },
      isLoading: false,
      isSuccess: true,
      isPlaceholderData: false,
      dataUpdatedAt: 1,
    };

    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );

    expect(trackEventByName).toHaveBeenCalledWith(
      'survey_started',
      expect.objectContaining({ resumed: true })
    );
  });
});
