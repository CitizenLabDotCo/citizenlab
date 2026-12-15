import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import HeatmapCell from '.';

describe('HeatmapCell', () => {
  it('shows the count and the change, and summarizes on press', async () => {
    const onPress = jest.fn();
    render(
      <HeatmapCell
        count={304}
        change="+57%"
        level="above"
        aria-label="Ideas about Cycling come 57% more often from Old Town"
        onPress={onPress}
      />
    );

    const cell = screen.getByRole('button', {
      name: 'Ideas about Cycling come 57% more often from Old Town',
    });
    expect(cell).toHaveTextContent('304+57%');
    await userEvent.click(cell);
    expect(onPress).toHaveBeenCalled();
  });

  it('shows only the count of a cell that counts nothing, and is not a button', () => {
    render(
      <HeatmapCell count={0} level="neutral" aria-label="Nobody from Harbour" />
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Nobody from Harbour' })
    ).toHaveTextContent('0');
  });
});
