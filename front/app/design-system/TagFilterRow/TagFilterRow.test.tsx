import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import TagFilterRow from '.';

describe('TagFilterRow', () => {
  it('filters by the row, and says when it does', async () => {
    const onPress = jest.fn();
    render(
      <TagFilterRow label="Culture" count={20} onPress={onPress} isCurrent />
    );

    const row = screen.getByRole('button', { name: 'Culture 20' });
    expect(row).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(row);
    expect(onPress).toHaveBeenCalled();
  });

  it('adds the tag to the filter with its box', async () => {
    const onChange = jest.fn();
    render(
      <TagFilterRow
        label="Culture"
        count={20}
        onPress={() => {}}
        filterCheck={{
          isSelected: false,
          onChange,
          label: 'Add Culture to the filter',
        }}
      />
    );

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Add Culture to the filter' })
    );
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
