import React from 'react';

import { fireEvent, render, screen } from 'utils/testUtils/rtl';

import AiSummaryCard from './AiSummaryCard';

describe('AiSummaryCard', () => {
  it('offers Refresh beside Explore when the summary can be written again', () => {
    const onRefresh = jest.fn();
    render(
      <AiSummaryCard
        readLine="Read 151 of 194 ideas"
        onExplore={jest.fn()}
        onRefresh={onRefresh}
      >
        Summary
      </AiSummaryCard>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));

    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Explore' })).toBeInTheDocument();
  });

  it('leaves Refresh out when there is no summary to write again', () => {
    render(
      <AiSummaryCard readLine="" onExplore={jest.fn()}>
        Summary
      </AiSummaryCard>
    );

    expect(
      screen.queryByRole('button', { name: 'Refresh' })
    ).not.toBeInTheDocument();
  });
});
