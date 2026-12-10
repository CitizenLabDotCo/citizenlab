import React from 'react';

import { IFlatCustomField, LogicType } from 'api/custom_fields/types';

import { makeCustomField } from 'utils/testUtils/customFields';
import { fireEvent, render, screen } from 'utils/testUtils/rtl';

import DisplayConditionInput from './DisplayConditionInput';

const colour = makeCustomField({
  id: 'colour',
  input_type: 'select',
  title_multiloc: { en: 'Favourite colour' },
  options: [
    { id: 'red', key: 'red', title_multiloc: { en: 'Red' } },
    { id: 'blue', key: 'blue', title_multiloc: { en: 'Blue' } },
  ],
});
const why = makeCustomField({
  id: 'why',
  input_type: 'text',
  title_multiloc: { en: 'Why?' },
});
const page1 = makeCustomField({ id: 'page-1', input_type: 'page' });
const page2 = makeCustomField({ id: 'page-2', input_type: 'page' });

const renderInput = (
  field: IFlatCustomField,
  fields: IFlatCustomField[] = [page1, colour, field]
) => {
  const onLogicChange = jest.fn<void, [LogicType]>();
  render(
    <DisplayConditionInput
      field={field}
      fields={fields}
      onLogicChange={onLogicChange}
      validationError="Something is wrong"
    />
  );
  return onLogicChange;
};

const withDisplay = (
  field: IFlatCustomField,
  display: LogicType['display']
): IFlatCustomField => ({ ...field, logic: { ...field.logic, display } });

describe('DisplayConditionInput', () => {
  it('says everyone sees a question without a condition', () => {
    renderInput(why);

    expect(screen.getByText('Show this question when')).toBeInTheDocument();
    expect(
      screen.getByText('Everyone sees this question.')
    ).toBeInTheDocument();
  });

  it('explains that a condition needs an earlier question', () => {
    renderInput(page2, [page1, page2]);

    expect(screen.getByText('Show this page when')).toBeInTheDocument();
    expect(
      screen.getByText(/add a question on an earlier page/)
    ).toBeInTheDocument();
  });

  it('adds a complete condition on the first earlier question', () => {
    const onLogicChange = renderInput(why);

    fireEvent.click(screen.getByText('Add a condition'));

    expect(onLogicChange).toHaveBeenCalledWith({
      display: { field: 'colour', op: 'present' },
    });
  });

  it('picks the first answer when an operator needs answers', () => {
    const onLogicChange = renderInput(
      withDisplay(why, { field: 'colour', op: 'present' })
    );

    fireEvent.change(screen.getByLabelText('Condition'), {
      target: { value: 'one_of' },
    });

    expect(onLogicChange).toHaveBeenCalledWith({
      display: { field: 'colour', op: 'one_of', value: ['red'] },
    });
  });

  it('offers the operators of the question type', () => {
    renderInput(withDisplay(why, { field: 'colour', op: 'present' }));

    const labels = Array.from(
      screen.getByLabelText('Condition').querySelectorAll('option')
    ).map((option) => option.textContent);
    expect(labels).toEqual(
      expect.arrayContaining([
        'is one of',
        'is answered, but not with',
        'is answered',
        'is not answered',
      ])
    );
    expect(labels).not.toContain('includes any of');
  });

  it('lists the points of a sentiment question by their labels', () => {
    const mood = makeCustomField({
      id: 'mood',
      input_type: 'sentiment_linear_scale',
      title_multiloc: { en: 'How do you feel?' },
      maximum: 3,
      linear_scale_label_1_multiloc: { en: 'Bad' },
      linear_scale_label_2_multiloc: { en: 'OK' },
      linear_scale_label_3_multiloc: {},
    });
    renderInput(withDisplay(why, { field: 'mood', op: 'one_of', value: [1] }), [
      page1,
      mood,
      why,
    ]);

    expect(screen.getByText('Bad')).toBeInTheDocument();
  });

  it('words the operators of a multiple choice question as ticking', () => {
    const topics = makeCustomField({
      id: 'topics',
      input_type: 'multiselect',
      title_multiloc: { en: 'Topics' },
      options: [
        { id: 'parks', key: 'parks', title_multiloc: { en: 'Parks' } },
        { id: 'paths', key: 'paths', title_multiloc: { en: 'Paths' } },
      ],
    });
    renderInput(withDisplay(why, { field: 'topics', op: 'present' }), [
      page1,
      topics,
      why,
    ]);

    const labels = Array.from(
      screen.getByLabelText('Condition').querySelectorAll('option')
    )
      .map((option) => option.textContent)
      .filter(Boolean);
    expect(labels).toEqual([
      'includes any of',
      'includes all of',
      'is answered, but includes none of',
      'is answered',
      'is not answered',
    ]);
  });

  it('keeps the rest of the logic when the condition is removed', () => {
    const onLogicChange = renderInput(
      withDisplay(
        { ...page2, logic: { next: 'page-end' } },
        { field: 'colour', op: 'present' }
      ),
      [page1, colour, page2]
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove the condition' })
    );

    expect(onLogicChange).toHaveBeenCalledWith({ next: 'page-end' });
  });

  it('does not submit the builder form when adding or removing a condition', () => {
    const onSubmit = jest.fn((event: React.FormEvent) =>
      event.preventDefault()
    );
    const renderInForm = (field: IFlatCustomField) =>
      render(
        <form onSubmit={onSubmit}>
          <DisplayConditionInput
            field={field}
            fields={[page1, colour, field]}
            onLogicChange={jest.fn()}
            validationError={undefined}
          />
        </form>
      );

    const { unmount } = renderInForm(why);
    fireEvent.click(screen.getByText('Add a condition'));
    unmount();
    renderInForm(withDisplay(why, { field: 'colour', op: 'present' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove the condition' })
    );

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows the validation error only when the condition is wrong', () => {
    renderInput(withDisplay(why, { field: 'colour', op: 'present' }));
    expect(screen.queryByText('Something is wrong')).not.toBeInTheDocument();
  });

  it('shows the validation error for a condition without answers', () => {
    renderInput(withDisplay(why, { field: 'colour', op: 'one_of', value: [] }));
    expect(screen.getByText('Something is wrong')).toBeInTheDocument();
  });
});
