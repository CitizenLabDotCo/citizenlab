import React from 'react';

import { trackEventByName } from 'utils/analytics';
import { updateSearchParams } from 'utils/cl-router/updateSearchParams';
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
  data?: { data: { id?: string; attributes?: Record<string, unknown> } };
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

let mockCustomFieldsQuery: {
  data?: Record<string, unknown>[];
  isLoading: boolean;
} = {
  data: customFields,
  isLoading: false,
};

jest.mock(
  'api/custom_fields/useCustomFields',
  () => () => mockCustomFieldsQuery
);

let mockSearch: Record<string, string> = {};
jest.mock('utils/router', () => ({
  useLocation: () => ({ pathname: '/projects/my-project/survey' }),
  useSearch: () => mockSearch,
}));

jest.mock('utils/cl-router/updateSearchParams', () => ({
  updateSearchParams: jest.fn(),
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

  const renderWithDropdown = (
    inputType: string,
    maximum?: number,
    minimum?: number
  ) => {
    mockCustomFieldsQuery = {
      data: [
        customFields[0],
        {
          ...customFields[1],
          input_type: inputType,
          required: false,
          dropdown_layout: true,
          maximum_select_count: maximum,
          minimum_select_count: minimum,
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
      ],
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

  it('does not show the minimum error while choosing in a dropdown', async () => {
    const user = userEvent.setup();
    renderWithDropdown('multiselect', undefined, 2);

    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Option 1' }));

    expect(screen.queryByTestId('error-message')).not.toBeInTheDocument();
  });

  it('locks the other multiselect dropdown options at the maximum', async () => {
    const user = userEvent.setup();
    renderWithDropdown('multiselect', 1);

    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Option 1' }));
    await user.click(screen.getByRole('combobox'));

    expect(screen.getByRole('option', { name: 'Option 2' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });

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
      ],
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

  // The error for too many choices renders below the tile grid, out of sight
  // on a long grid. Locking the other tiles at the maximum means it can't
  // happen.
  it('locks the other tiles at the maximum, so Next can continue', async () => {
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
      ],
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

    expect(checkboxes[2]).not.toBeChecked();
    expect(checkboxes[2]).toBeDisabled();
    expect(checkboxes[3]).toBeDisabled();
    expect(screen.queryByTestId('error-message')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(await screen.findByText(/Question Two/i)).toBeInTheDocument();
  });
});

describe('SurveyForm — scrolling to an invalid answer', () => {
  const renderWithImageQuestion = ({
    minimum,
    maximum,
  }: {
    minimum?: number;
    maximum?: number;
  }) => {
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
          minimum_select_count: minimum,
          maximum_select_count: maximum,
          options: ['a', 'b', 'c'].map((key) => ({
            id: `option-${key}`,
            key,
            title_multiloc: { en: `Option ${key}` },
          })),
        },
        ...customFields.slice(2),
      ],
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
  // out of sight, so the last scroll, the one the page ends on, has to target
  // the error.
  const expectScrolledToError = () => {
    const error = screen.getByTestId('error-message');
    const lastScrolled = jest
      .mocked(Element.prototype.scrollIntoView)
      .mock.contexts.at(-1);
    expect(lastScrolled instanceof Node && error.contains(lastScrolled)).toBe(
      true
    );
    expect(screen.queryByText(/Question Two/i)).not.toBeInTheDocument();
  };

  // The minimum is only checked on Next, so picking too few shows no error yet.
  const selectTooFew = async (user: ReturnType<typeof userEvent.setup>) => {
    const checkboxes = await screen.findAllByRole('checkbox');
    await user.click(checkboxes[0]);
    expect(screen.queryByTestId('error-message')).not.toBeInTheDocument();
    jest.mocked(Element.prototype.scrollIntoView).mockClear();
  };

  it('does not show or scroll to the minimum error while choosing', async () => {
    const user = userEvent.setup();
    renderWithImageQuestion({ minimum: 2 });
    await selectTooFew(user);

    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
  });

  it('clears the minimum error as soon as enough options are picked', async () => {
    const user = userEvent.setup();
    renderWithImageQuestion({ minimum: 2 });
    await selectTooFew(user);
    await user.click(screen.getByRole('button', { name: /next/i }));
    await screen.findByTestId('error-message');

    await user.click(screen.getAllByRole('checkbox')[1]);

    await waitFor(() =>
      expect(screen.queryByTestId('error-message')).not.toBeInTheDocument()
    );
  });

  it('scrolls to the error when Next fails validation', async () => {
    const user = userEvent.setup();
    renderWithImageQuestion({ minimum: 2 });
    await selectTooFew(user);

    await user.click(screen.getByRole('button', { name: /next/i }));

    await waitFor(() => expectScrolledToError());
  });

  it('scrolls to the error when Enter in a text question fails validation', async () => {
    const user = userEvent.setup();
    renderWithImageQuestion({ minimum: 2 });
    await selectTooFew(user);

    await user.type(screen.getByLabelText(/Text Question/i), '{Enter}');

    await waitFor(() => expectScrolledToError());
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
        ],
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
      jest.mocked(Element.prototype.scrollIntoView).mockClear();
      await user.click(await screen.findByRole('textbox'));
      await user.tab();
      await screen.findByTestId('error-message');
      // An error shown when leaving the box doesn't move the page.
      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: /next/i }));

      await waitFor(() => expectScrolledToError());
      expect(screen.getByRole('textbox')).toHaveFocus();
    }
  );

  it('scrolls to an error that only appears on submit', async () => {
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

    await waitFor(() => expectScrolledToError());
  });

  it('goes only to the first invalid question when several fail', async () => {
    const user = userEvent.setup();
    mockCustomFieldsQuery = {
      data: [
        customFields[0],
        customFields[1],
        {
          ...customFields[1],
          id: 'q-image',
          key: 'question_image',
          title_multiloc: { en: 'Image Question' },
          input_type: 'multiselect_image',
          required: false,
          minimum_select_count: 2,
          options: ['a', 'b', 'c'].map((key) => ({
            id: `option-${key}`,
            key,
            title_multiloc: { en: `Option ${key}` },
          })),
        },
        ...customFields.slice(2),
      ],
      isLoading: false,
    };
    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );
    await user.click((await screen.findAllByRole('checkbox'))[0]);
    jest.mocked(Element.prototype.scrollIntoView).mockClear();
    jest.mocked(Element.prototype.scrollTo).mockClear();

    await user.click(screen.getByRole('button', { name: /next/i }));

    await waitFor(() =>
      expect(screen.getAllByTestId('error-message')).toHaveLength(2)
    );
    const firstError = document.querySelector(
      '[data-question-id="q1"] [data-testid="error-message"]'
    );
    await waitFor(() =>
      expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
    );
    // Neither the errors nor a scroll to the top compete with it.
    jest
      .mocked(Element.prototype.scrollIntoView)
      .mock.contexts.forEach((element) => expect(element).toBe(firstError));
    expect(Element.prototype.scrollTo).not.toHaveBeenCalled();
  });

  // The rating field renders a hidden input before its slider.
  it('focuses the slider of a required rating question', async () => {
    const user = userEvent.setup();
    mockCustomFieldsQuery = {
      data: [
        customFields[0],
        { ...customFields[1], input_type: 'rating', maximum: 5 },
        ...customFields.slice(2),
      ],
      isLoading: false,
    };
    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );
    await screen.findByRole('slider');

    await user.click(screen.getByRole('button', { name: /next/i }));

    await waitFor(() => expect(screen.getByRole('slider')).toHaveFocus());
  });

  // An admin can lower the maximum after answers were saved. The options
  // the respondent didn't pick are then locked, so focus has to skip them.
  it('focuses a picked option when a saved answer is over the maximum', async () => {
    const user = userEvent.setup();
    const noDraft = mockDraftIdeaQuery;
    mockDraftIdeaQuery = {
      ...noDraft,
      data: { data: { attributes: { question_image: ['b', 'c'] } } },
    };
    try {
      renderWithImageQuestion({ maximum: 1 });
      const checkboxes = await screen.findAllByRole('checkbox');
      expect(checkboxes[0]).toBeDisabled();

      await user.click(screen.getByRole('button', { name: /next/i }));

      await waitFor(() => expect(checkboxes[1]).toHaveFocus());
    } finally {
      mockDraftIdeaQuery = noDraft;
    }
  });

  // The date picker's only control is a button.
  it('focuses the picker of a required date question', async () => {
    const user = userEvent.setup();
    mockCustomFieldsQuery = {
      data: [
        customFields[0],
        { ...customFields[1], input_type: 'date' },
        ...customFields.slice(2),
      ],
      isLoading: false,
    };
    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );
    const picker = await waitFor(() => {
      const button = document.querySelector('.e2e-date-single-picker-input');
      expect(button).toBeInTheDocument();
      return button;
    });

    await user.click(screen.getByRole('button', { name: /next/i }));

    await waitFor(() => expect(picker).toHaveFocus());
  });

  it('still moves on when the selection is within the maximum', async () => {
    const user = userEvent.setup();
    renderWithImageQuestion({ maximum: 2 });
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

describe('SurveyForm — an answer carried by the link', () => {
  const noDraft = {
    data: undefined,
    isLoading: false,
    isSuccess: true,
    isPlaceholderData: false,
    dataUpdatedAt: 1,
  };

  beforeEach(() => {
    mockAddIdea.mockClear();
    jest.mocked(updateSearchParams).mockClear();
    mockDraftIdeaQuery = noDraft;
    mockCustomFieldsQuery = {
      data: [
        customFields[0],
        { ...customFields[1], input_type: 'sentiment_linear_scale' },
        ...customFields.slice(2),
      ],
      isLoading: false,
    };
    mockSearch = { answer_field_id: 'q1', answer_value: '4' };
  });

  afterEach(() => {
    mockSearch = {};
  });

  it('opens with that answer selected and sends it', async () => {
    const user = userEvent.setup();

    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );

    expect(
      await screen.findByRole('button', { name: '4 out of 5', pressed: true })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next/i }));
    await user.type(
      await screen.findByLabelText(/Question Two/i),
      'page-2-answer'
    );
    await user.click(screen.getByRole('button', { name: /submit/i }));

    await waitFor(() => expect(mockAddIdea).toHaveBeenCalledTimes(1));
    expect(mockAddIdea).toHaveBeenCalledWith(
      expect.objectContaining({
        requestBody: expect.objectContaining({ question_one: 4 }),
      })
    );
  });

  it('shows that answer over an earlier one in a saved draft', async () => {
    mockDraftIdeaQuery = {
      ...noDraft,
      data: { data: { id: 'draft-1', attributes: { question_one: 2 } } },
    };

    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );

    expect(
      await screen.findByRole('button', { name: '4 out of 5', pressed: true })
    ).toBeInTheDocument();
  });

  it('takes the answer out of the address', () => {
    render(
      <SurveyForm
        projectId="project-1"
        phaseId="phase-1"
        participationMethod="native_survey"
      />
    );

    expect(updateSearchParams).toHaveBeenCalledWith({
      answer_field_id: undefined,
      answer_value: undefined,
    });
  });
});
