import React from 'react';

import { IFlatCustomField, LogicType } from 'api/custom_fields/types';

import { saveSurveyAsPDF } from 'containers/Admin/projects/project/surveyFormAssets/saveSurveyAsPDF';

import { render, screen, userEvent, waitFor } from 'utils/testUtils/rtl';

import PDFExportModal from './index';

// The real hook, as the error names a question by its title in another
// language, which the shared mock doesn't do.
jest.unmock('hooks/useLocalize');

jest.mock('api/phases/usePhase', () => () => ({
  data: {
    data: {
      id: 'phase-1',
      attributes: { participation_method: 'native_survey' },
    },
  },
}));

// Stable references, because the modal resets its form whenever they change.
const mockCustomForm = {
  data: {
    data: {
      attributes: {
        print_start_multiloc: {},
        print_end_multiloc: {},
        print_personal_data_fields: false,
      },
    },
  },
};
jest.mock('api/custom_form/useCustomForm', () => () => mockCustomForm);

jest.mock('api/custom_form/useUpdateCustomForm', () => () => ({
  mutateAsync: () => Promise.resolve(),
}));

jest.mock(
  'containers/Admin/projects/project/surveyFormAssets/saveSurveyAsPDF',
  () => ({ saveSurveyAsPDF: jest.fn(() => Promise.resolve()) })
);

let mockCustomFields: {
  data: (Pick<IFlatCustomField, 'id' | 'logic'> & Partial<IFlatCustomField>)[];
} = {
  data: [],
};
jest.mock('api/custom_fields/useCustomFields', () => () => mockCustomFields);

const setFieldLogic = (logic: LogicType[]) => {
  mockCustomFields = {
    data: logic.map((fieldLogic, index) => ({
      id: `field-${index}`,
      logic: fieldLogic,
    })),
  };
};

const renderModal = (variant?: 'panel') =>
  render(
    <PDFExportModal
      phaseId="phase-1"
      open
      formType="survey"
      onClose={() => undefined}
      variant={variant}
    />
  );

describe('PDFExportModal form logic option', () => {
  beforeEach(() => {
    jest.mocked(saveSurveyAsPDF).mockClear();
  });

  it.each<[string, LogicType[]]>([
    [
      'a page has jumps',
      [
        {},
        {
          jumps: [{ when: { all: [{ field: 'q', op: 'absent' }] }, goto: 'p' }],
        },
      ],
    ],
    ['a page has a default next page', [{ next: 'p' }, {}]],
  ])(
    'offers the logic option, checked, and exports with logic when %s',
    async (_, logic: LogicType[]) => {
      setFieldLogic(logic);
      renderModal();

      const checkbox = await screen.findByRole('checkbox', {
        name: /Include form logic/,
      });
      await waitFor(() => expect(checkbox).toBeChecked());

      await userEvent.click(
        screen.getByRole('button', { name: /Download PDF form/ })
      );

      await waitFor(() =>
        expect(saveSurveyAsPDF).toHaveBeenCalledWith(
          expect.objectContaining({ include_logic: true })
        )
      );
    }
  );

  it('does not offer the logic option when every jumps list is empty', async () => {
    setFieldLogic([{}, { jumps: [] }]);
    renderModal();

    await userEvent.click(
      await screen.findByRole('button', { name: /Download PDF form/ })
    );

    expect(
      screen.queryByRole('checkbox', { name: /Include form logic/ })
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(saveSurveyAsPDF).toHaveBeenCalledWith(
        expect.objectContaining({ include_logic: false })
      )
    );
  });

  it('offers the logic option in the new back office version too', async () => {
    setFieldLogic([{ next: 'p' }, {}]);
    renderModal('panel');

    const checkbox = await screen.findByRole('checkbox', {
      name: /Include form logic/,
    });
    await waitFor(() => expect(checkbox).toBeChecked());

    await userEvent.click(
      screen.getByRole('button', { name: /Download PDF form/ })
    );

    await waitFor(() =>
      expect(saveSurveyAsPDF).toHaveBeenCalledWith(
        expect.objectContaining({ include_logic: true })
      )
    );
  });
});

describe('PDFExportModal questions without a title in the language of the PDF', () => {
  const question = {
    logic: {},
    enabled: true,
    include_in_printed_form: true,
    input_type: 'select' as const,
  };

  beforeEach(() => {
    jest.mocked(saveSurveyAsPDF).mockClear();
    mockCustomFields = {
      data: [
        { ...question, id: 'page', input_type: 'page', title_multiloc: {} },
        {
          ...question,
          id: 'untitled',
          title_multiloc: { en: '', 'nl-BE': 'Vraag een' },
          options: [{ title_multiloc: { en: 'Yes' } }],
        },
        {
          ...question,
          id: 'untitled-option',
          title_multiloc: { en: 'Your city' },
          options: [{ title_multiloc: { 'nl-BE': 'Gent' } }],
        },
        {
          ...question,
          id: 'untitled-statement',
          input_type: 'matrix_linear_scale',
          title_multiloc: { en: 'Do you agree?' },
          matrix_statements: [
            { id: 's1', key: 's1', title_multiloc: { en: 'Parks' } },
            { id: 's2', key: 's2', title_multiloc: { en: ' ' } },
          ],
        },
        {
          ...question,
          id: 'not-printed',
          include_in_printed_form: false,
          title_multiloc: { 'nl-BE': 'Niet geprint' },
        },
        {
          ...question,
          id: 'titled',
          title_multiloc: { en: 'Your age' },
          options: [{ title_multiloc: { en: '18-25' } }],
        },
      ],
    };
  });

  it.each<[string, 'panel' | undefined]>([
    ['legacy', undefined],
    ['panel', 'panel'],
  ])('names them and does not download the PDF (%s)', async (_, variant) => {
    renderModal(variant);

    await userEvent.click(
      await screen.findByRole('button', { name: /Download PDF form/ })
    );

    expect(
      await screen.findByText(
        /these questions have no text in English, for the question or one of its answer options or statements: Vraag een, Your city, and Do you agree\?\./
      )
    ).toBeInTheDocument();
    expect(saveSurveyAsPDF).not.toHaveBeenCalled();
  });
});
