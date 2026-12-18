import React from 'react';

import { makeCustomField } from 'utils/testUtils/customFields';
import { fireEvent, render, screen, userEvent } from 'utils/testUtils/rtl';

import RangeInput from './RangeInput';

const SCALE_VALUE_IN_LOGIC =
  'Rules use answers above the new maximum. Lowering the maximum also deletes all rules that use them.';

// Rules use answers up to 4.
const renderRange = () => {
  const update = jest.fn();
  render(
    <RangeInput
      editor={{
        field: makeCustomField({
          id: 'scale',
          input_type: 'linear_scale',
          maximum: 5,
        }),
        update,
        error: () => undefined,
        touch: jest.fn(),
      }}
      isAboveInLogic={(maximum) => maximum < 4}
    />
  );
  const choose = (maximum: number) =>
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: String(maximum) },
    });
  return { update, choose };
};

const confirm = () =>
  userEvent.click(
    document.querySelector<HTMLElement>(
      '[data-cy="e2e-confirm-delete-with-logic"]'
    ) as HTMLElement
  );

describe('Lowering the maximum of a scale that logic uses', () => {
  it('asks first, then lowers it', async () => {
    const { update, choose } = renderRange();

    choose(3);
    expect(screen.getByText(SCALE_VALUE_IN_LOGIC)).toBeInTheDocument();
    expect(
      screen.getByText('Are you sure you want to lower the maximum?')
    ).toBeInTheDocument();
    expect(update).not.toHaveBeenCalled();

    await confirm();
    expect(update).toHaveBeenCalledWith({ maximum: 3 });
  });

  // Picking an option of a native select in Chrome fires change, then a click
  // on the select.
  it('keeps asking after the click that follows choosing an option', async () => {
    const { update, choose } = renderRange();
    const select = screen.getByRole('combobox');

    choose(3);
    fireEvent.click(select);

    expect(screen.getByText(SCALE_VALUE_IN_LOGIC)).toBeInTheDocument();
    await confirm();
    expect(update).toHaveBeenCalledWith({ maximum: 3 });
  });

  it('keeps it when cancelled', async () => {
    const { update, choose } = renderRange();

    choose(3);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(update).not.toHaveBeenCalled();
  });

  it('lowers it right away when no rule uses the answers above it', () => {
    const { update, choose } = renderRange();

    choose(4);
    expect(screen.queryByText(SCALE_VALUE_IN_LOGIC)).not.toBeInTheDocument();
    expect(update).toHaveBeenCalledWith({ maximum: 4 });
  });
});
