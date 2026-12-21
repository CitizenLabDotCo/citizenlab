import React, { useState } from 'react';

import { IOptionsType } from 'api/custom_fields/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import ConfigOptionsWithLocaleSwitcher from '.';

const options: IOptionsType[] = [
  { id: 'used', title_multiloc: { en: 'Used' } },
  { id: 'unused', title_multiloc: { en: 'Unused' } },
];

const OPTION_IN_LOGIC =
  'This answer option is used in logic. Deleting it also deletes all rules that use it.';
const STATEMENT_IN_LOGIC =
  'This statement is used in logic. Deleting it also deletes all rules that use it.';

const renderOptions = (listType?: 'statement') => {
  const onChange = jest.fn();
  render(
    <ConfigOptionsWithLocaleSwitcher
      options={options}
      onChange={onChange}
      onBlur={jest.fn()}
      locales={['en']}
      platformLocale="en"
      inputType={listType ? 'matrix_linear_scale' : 'select'}
      listType={listType}
      isInLogic={(id) => id === 'used'}
    />
  );
  // The options after the last change.
  const result = () => onChange.mock.calls.at(-1)?.[0](options);
  return { onChange, result };
};

// The design system's Button drops the remove buttons' aria-label, so they
// are found as the option rows' text buttons.
const removeButtons = () =>
  Array.from(document.querySelectorAll<HTMLElement>('button.Button.text'));

const confirm = () =>
  userEvent.click(
    document.querySelector<HTMLElement>(
      '[data-cy="e2e-confirm-delete-with-logic"]'
    ) as HTMLElement
  );

describe('Removing an option that logic uses', () => {
  it('asks first, then removes it', async () => {
    const { onChange, result } = renderOptions();

    await userEvent.click(removeButtons()[0]);
    expect(screen.getByText(OPTION_IN_LOGIC)).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();

    await confirm();
    expect(result()).toEqual([options[1]]);
  });

  it('keeps it when cancelled', async () => {
    const { onChange } = renderOptions();

    await userEvent.click(removeButtons()[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('removes an option that no rule uses right away', async () => {
    const { result } = renderOptions();

    await userEvent.click(removeButtons()[1]);
    expect(screen.queryByText(OPTION_IN_LOGIC)).not.toBeInTheDocument();
    expect(result()).toEqual([options[0]]);
  });

  it('speaks of a statement in a matrix', async () => {
    renderOptions('statement');

    await userEvent.click(removeButtons()[0]);
    expect(screen.getByText(STATEMENT_IN_LOGIC)).toBeInTheDocument();
  });
});

// Keeps the options in state, as the form builder does, so that a change
// renders again.
const StatefulOptions = ({ initial }: { initial: IOptionsType[] }) => {
  const [current, setCurrent] = useState(initial);
  return (
    <>
      <ConfigOptionsWithLocaleSwitcher
        options={current}
        onChange={(change) => setCurrent(change)}
        onBlur={jest.fn()}
        locales={['en']}
        platformLocale="en"
        inputType="select"
        isInLogic={(id) => id === 'other'}
      />
      <output data-testid="options">
        {current.map((option) => option.id).join(',')}
      </output>
    </>
  );
};

describe('Enter in the options', () => {
  const withOther: IOptionsType[] = [
    { id: 'a', title_multiloc: { en: 'A' } },
    { id: 'other', title_multiloc: { en: 'Other' }, other: true },
  ];
  const optionIds = () => screen.getByTestId('options').textContent;

  it('confirms turning off "Other" without adding an option', async () => {
    render(<StatefulOptions initial={withOther} />);

    await userEvent.click(
      document.querySelector<HTMLElement>(
        '[data-cy="e2e-other-option-toggle"] input'
      ) as HTMLElement
    );
    document
      .querySelector<HTMLElement>(
        '[data-cy="e2e-confirm-delete-with-logic"] button'
      )
      ?.focus();
    await userEvent.keyboard('{Enter}');

    expect(optionIds()).toBe('a');
  });

  it('still adds an option from an option input', async () => {
    render(<StatefulOptions initial={withOther} />);

    document.querySelector<HTMLElement>('#e2e-option-input-0')?.focus();
    await userEvent.keyboard('{Enter}');

    expect(optionIds().split(',')).toHaveLength(3);
  });
});
