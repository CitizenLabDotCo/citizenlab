import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import ProgressBar from '.';

describe('ProgressBar', () => {
  it('names the bar with its label and reports the value', () => {
    render(<ProgressBar label="Tagging 12 ideas…" value={0.25} />);

    const bar = screen.getByRole('progressbar', { name: 'Tagging 12 ideas…' });
    expect(bar).toHaveAttribute('aria-valuenow', '25');
  });

  it('keeps the value between 0 and 1', () => {
    render(<ProgressBar label="Done" value={3} />);

    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '100'
    );
  });
});
