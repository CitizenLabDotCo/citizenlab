import React from 'react';

import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';

import { render, screen } from 'utils/testUtils/rtl';

import SummaryReadLine from './SummaryReadLine';

jest.mock('api/ideas_filter_counts/useIdeasFilterCounts', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const mockCounts = useIdeasFilterCounts as jest.Mock;

describe('SummaryReadLine', () => {
  it('says "just now" in lower case inside the sentence', () => {
    mockCounts.mockReturnValue({
      data: { data: { attributes: { total: 153 } } },
    });
    render(
      <SummaryReadLine
        projectId="project"
        phaseId="phase"
        participationMethod="ideation"
        readCount={151}
        generatedAt={new Date().toISOString()}
        createdAt="2026-12-08T09:00:00.000Z"
      />
    );

    expect(
      screen.getByText('Read 151 of 153 inputs · Updated just now')
    ).toBeInTheDocument();
  });

  it('dates a summary without a generated_at from when it was created', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-15T09:00:00.000Z'));
    mockCounts.mockReturnValue({
      data: { data: { attributes: { total: 157 } } },
    });
    render(
      <SummaryReadLine
        projectId="project"
        phaseId="phase"
        participationMethod="ideation"
        readCount={151}
        generatedAt={null}
        createdAt="2026-12-08T09:00:00.000Z"
      />
    );

    expect(screen.queryByText(/just now/)).not.toBeInTheDocument();
    expect(screen.getByText(/Read 151 of 157 inputs · /)).toBeInTheDocument();
    jest.useRealTimers();
  });
});
