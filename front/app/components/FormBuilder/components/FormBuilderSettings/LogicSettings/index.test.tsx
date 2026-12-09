import React from 'react';

import { IFlatCustomField } from 'api/custom_fields/types';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { makeCustomField } from 'utils/testUtils/customFields';
import { render, screen } from 'utils/testUtils/rtl';

import LogicSettings from '.';

jest.mock('hooks/useFeatureFlag', () => jest.fn(() => false));

const renderLogicSettings = (
  question: IFlatCustomField,
  page1Logic: IFlatCustomField['logic'] = {}
) => {
  const fields = [
    makeCustomField({ id: 'page-1', input_type: 'page', logic: page1Logic }),
    question,
    makeCustomField({ id: 'page-2', input_type: 'page' }),
    makeCustomField({ id: 'page-end', key: 'form_end', input_type: 'page' }),
  ];
  const field = fields[1];

  render(
    <LogicSettings
      editor={{
        field,
        update: jest.fn(),
        error: () => undefined,
        touch: jest.fn(),
      }}
      fields={fields}
      onFieldsChange={jest.fn()}
      builderConfig={undefined}
    />
  );
};

const select = (required: boolean) =>
  makeCustomField({
    id: 'q',
    input_type: 'select',
    required,
    options: [
      { id: 'option-a', key: 'a', title_multiloc: { en: 'Option A' } },
      { id: 'option-b', key: 'b', title_multiloc: { en: 'Option B' } },
      { id: 'option-untitled', key: 'c', title_multiloc: { en: '' } },
    ],
  });

describe('LogicSettings answers', () => {
  it('offers a rule per titled option, any other answer and no answer for an optional select', () => {
    renderLogicSettings(select(false));

    expect(screen.getByText('Option A')).toBeInTheDocument();
    expect(screen.getByText('Option B')).toBeInTheDocument();
    expect(screen.getByText('If any other answer')).toBeInTheDocument();
    expect(screen.getByText('If not answered')).toBeInTheDocument();
  });

  it('does not offer a no-answer rule for a required question', () => {
    renderLogicSettings(select(true));

    expect(screen.getByText('If any other answer')).toBeInTheDocument();
    expect(screen.queryByText('If not answered')).not.toBeInTheDocument();
  });

  it('leaves out options without a title in the current locale', () => {
    renderLogicSettings(select(false));

    expect(screen.getAllByText('If answer is:')).toHaveLength(2);
  });

  it.each(['linear_scale', 'rating'] as const)(
    'offers a rule per value from 1 to the maximum for a %s question',
    (inputType) => {
      renderLogicSettings(
        makeCustomField({ id: 'q', input_type: inputType, maximum: 3 })
      );

      ['1', '2', '3'].forEach((value) =>
        expect(screen.getByText(value)).toBeInTheDocument()
      );
      expect(screen.queryByText('4')).not.toBeInTheDocument();
      expect(screen.getByText('If any other answer')).toBeInTheDocument();
      expect(screen.getByText('If not answered')).toBeInTheDocument();
    }
  );

  describe('on a sentiment question', () => {
    const mood = makeCustomField({
      id: 'q',
      input_type: 'sentiment_linear_scale',
      maximum: 3,
      linear_scale_label_1_multiloc: { en: 'Bad' },
      linear_scale_label_2_multiloc: { en: 'OK' },
      linear_scale_label_3_multiloc: {},
    });

    it('offers a rule per value, by its label, with advanced survey logic', () => {
      jest.mocked(useFeatureFlag).mockReturnValue(true);
      renderLogicSettings(mood);

      ['Bad', 'OK', '3'].forEach((label) =>
        expect(screen.getByText(label)).toBeInTheDocument()
      );
    });

    it('offers no rules without advanced survey logic', () => {
      jest.mocked(useFeatureFlag).mockReturnValue(false);
      renderLogicSettings(mood);

      expect(screen.queryByText('Bad')).not.toBeInTheDocument();
      expect(screen.queryByText('If any other answer')).not.toBeInTheDocument();
    });
  });
});

describe('LogicSettings rules', () => {
  it("shows the jumps of the question's page as its rules", () => {
    renderLogicSettings(select(false), {
      jumps: [
        {
          when: { field: 'q', op: 'one_of', value: ['option-a'] },
          goto: 'page-2',
        },
        { when: { field: 'q', op: 'absent' }, goto: 'end' },
      ],
    });

    expect(
      document.querySelectorAll('[data-cy="e2e-rule-input-select"]')
    ).toHaveLength(2);
  });
});
