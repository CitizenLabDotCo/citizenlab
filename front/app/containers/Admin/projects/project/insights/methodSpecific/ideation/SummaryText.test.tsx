import React from 'react';

import useAnalysisBackgroundTask from 'api/analysis_background_tasks/useAnalysisBackgroundTask';

import { fireEvent, render, screen } from 'utils/testUtils/rtl';

import SummaryText from './SummaryText';

jest.mock('api/analysis_background_tasks/useAnalysisBackgroundTask', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock(
  'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/useCitedInputTitle',
  () => jest.fn(() => 'Benches by the river')
);
jest.mock(
  'containers/Admin/projects/project/analysis/Insights/InsightBody',
  () => () => <p>Writing the summary</p>
);

const mockTask = useAnalysisBackgroundTask as jest.Mock;
const taskIn = (state: string) =>
  mockTask.mockReturnValue({ data: { data: { attributes: { state } } } });

const a = '0b5e6a52-1c2d-4e3f-8a9b-0c1d2e3f4a5b';
const b = '9f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a';
const summary = `Greener streets come up often [${a}].\n\nPeople want benches [${b}], [${a}].`;

const renderSummary = (onOpenInput = jest.fn()) =>
  render(
    <SummaryText
      summary={summary}
      analysisId="analysis"
      projectId="project"
      phaseId="phase"
      backgroundTaskId="task"
      inputTerm="idea"
      onOpenInput={onOpenInput}
    />
  );

describe('SummaryText', () => {
  it('numbers each cited idea once, in the order it is first cited, and opens it', () => {
    taskIn('succeeded');
    const onOpenInput = jest.fn();
    const { container } = renderSummary(onOpenInput);

    expect(container.querySelectorAll('p')).toHaveLength(2);
    expect(
      screen.getAllByRole('button', { name: 'Open the idea behind this (1)' })
    ).toHaveLength(2);

    fireEvent.click(
      screen.getByRole('button', { name: 'Open the idea behind this (2)' })
    );
    expect(onOpenInput).toHaveBeenCalledWith(b);
  });

  it('leaves a summary being written again to the analysis body', () => {
    taskIn('in_progress');
    renderSummary();

    expect(screen.getByText('Writing the summary')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
