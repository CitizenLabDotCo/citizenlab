import React from 'react';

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
