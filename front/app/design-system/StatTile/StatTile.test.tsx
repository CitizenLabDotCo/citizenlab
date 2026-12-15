import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import StatTile from '.';

describe('StatTile', () => {
  it('is plain text without a tooltip', () => {
    render(<StatTile label="Visitors" value="312" />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('Visitors')).toBeInTheDocument();
    expect(screen.getByText('312')).toBeInTheDocument();
  });

  it('is named by its label and value and described by its tooltip', async () => {
    const user = userEvent.setup();
    render(
      <StatTile
        label="Visitors"
        value="312"
        tooltip="Unique visitors during the phase."
      />
    );

    const tile = screen.getByRole('img', { name: 'Visitors: 312' });
    await user.tab();
    expect(tile).toHaveFocus();
    expect(
      await screen.findByRole('tooltip', {
        name: 'Unique visitors during the phase.',
      })
    ).toBeInTheDocument();
    expect(tile).toHaveAccessibleDescription(
      'Unique visitors during the phase.'
    );
  });
});
