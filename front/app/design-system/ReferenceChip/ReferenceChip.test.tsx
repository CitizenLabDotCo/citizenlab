import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import ReferenceChip from '.';

describe('ReferenceChip', () => {
  it('opens its source', async () => {
    const onPress = jest.fn();
    render(
      <ReferenceChip
        aria-label="Open source 1"
        tooltip="A title"
        onPress={onPress}
      >
        {1}
      </ReferenceChip>
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Open source 1' })
    );
    expect(onPress).toHaveBeenCalled();
  });

  it('does not open a deleted source, and says why', async () => {
    const onPress = jest.fn();
    render(
      <ReferenceChip
        aria-label="Open source 1"
        tooltip="A title"
        onPress={onPress}
        deletedReason="This idea was deleted"
      >
        {1}
      </ReferenceChip>
    );

    const chip = screen.getByRole('button', { name: 'Open source 1' });
    expect(chip).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(chip);
    expect(onPress).not.toHaveBeenCalled();
  });
});
