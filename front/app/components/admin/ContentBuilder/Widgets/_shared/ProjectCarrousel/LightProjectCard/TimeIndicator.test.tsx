import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import TimeIndicator from './TimeIndicator';

describe('<TimeIndicator />', () => {
  it('does not say "0 days" when the project starts in less than a day', () => {
    render(
      <TimeIndicator
        currentPhaseEndsAt={null}
        projectStartsInDays={0}
        projectEndedDaysAgo={null}
      />
    );

    expect(screen.queryByText(/\b0 days\b/)).not.toBeInTheDocument();
    expect(
      screen.getByText('Starting in less than one day')
    ).toBeInTheDocument();
  });
});

describe('<TimeIndicator /> start text', () => {
  it.each([
    [1, 'Starting in 1 day'],
    [5, 'Starting in 5 days'],
    [13, 'Starting in 13 days'],
    [14, 'Starting in 2 weeks'],
  ])('shows the right text when starting in %i days', (days, text) => {
    render(
      <TimeIndicator
        currentPhaseEndsAt={null}
        projectStartsInDays={days}
        projectEndedDaysAgo={null}
      />
    );

    expect(screen.getByText(text)).toBeInTheDocument();
  });
});
