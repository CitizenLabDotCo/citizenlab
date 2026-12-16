import React from 'react';

import useAnalysisInsights from 'api/analysis_insights/useAnalysisInsights';

import { render } from 'utils/testUtils/rtl';

import AiSummary from './AiSummary';

const preCheck = jest.fn();

jest.mock('api/analyses/useAnalyses', () =>
  jest.fn(() => ({
    data: { data: [{ id: 'analysisId' }] },
    isLoading: false,
  }))
);
jest.mock('api/analyses/useAddAnalysis', () =>
  jest.fn(() => ({ mutate: jest.fn(), isPending: false }))
);
jest.mock('api/analysis_inputs/useInfiniteAnalysisInputs', () =>
  jest.fn(() => ({ data: { pages: [{ meta: { filtered_count: 25 } }] } }))
);
jest.mock('api/analysis_insights/useAnalysisInsights');
jest.mock('api/analysis_summaries/useAnalysisSummary', () =>
  jest.fn(() => ({ data: undefined }))
);
jest.mock('api/analysis_summaries/useAddAnalysisSummary', () =>
  jest.fn(() => ({ mutate: jest.fn(), isPending: false }))
);
jest.mock('api/analysis_summaries/useRegenerateAnalysisSummary', () =>
  jest.fn(() => ({ mutate: jest.fn(), isPending: false }))
);
jest.mock('api/analysis_summary_pre_check/useAddAnalysisSummaryPreCheck', () =>
  jest.fn(() => ({ mutate: preCheck, isPending: false }))
);
jest.mock('api/phases/usePhase', () => jest.fn(() => ({ data: undefined })));
jest.mock('hooks/useFeatureFlag', () => jest.fn(() => true));
jest.mock('hooks/useProjectBackofficeRedesign', () => jest.fn(() => true));
jest.mock(
  'containers/Admin/projects/project/backofficeRedesign/ListInsights/useListInsightsNavigation',
  () => jest.fn(() => ({ backToList: jest.fn(), showInList: jest.fn() }))
);
jest.mock('../../word/useWordSection', () => ({ useWordSection: jest.fn() }));
jest.mock('utils/router', () => ({
  ...jest.requireActual('utils/router'),
  useParams: () => ({ projectId: 'projectId' }),
}));

const insight = (type: string) => ({
  relationships: { insightable: { data: { type, id: `${type}Id` } } },
});

const renderWithInsights = (types: string[]) => {
  (useAnalysisInsights as jest.Mock).mockReturnValue({
    data: { data: types.map(insight) },
    isLoading: false,
  });
  render(<AiSummary phaseId="phaseId" participationMethod="ideation" />);
};

describe('<AiSummary /> automatic summary', () => {
  beforeEach(() => preCheck.mockClear());

  it('writes a summary when the phase only has Ask AI questions', () => {
    renderWithInsights(['analysis_question']);

    expect(preCheck).toHaveBeenCalledTimes(1);
  });

  it('writes a summary when the phase has no insights at all', () => {
    renderWithInsights([]);

    expect(preCheck).toHaveBeenCalledTimes(1);
  });

  it('keeps the existing summary instead of writing another', () => {
    renderWithInsights(['analysis_question', 'summary']);

    expect(preCheck).not.toHaveBeenCalled();
  });
});
