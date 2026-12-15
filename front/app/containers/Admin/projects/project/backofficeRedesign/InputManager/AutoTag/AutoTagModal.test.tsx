import React from 'react';

import { render, screen, userEvent, waitFor } from 'utils/testUtils/rtl';

import AutoTagModal from './AutoTagModal';
import { AutoTagPlan } from './methods';

const mockLaunch = jest.fn();
jest.mock(
  'api/analysis_background_tasks/useLaunchAnalysisAutotagging',
  () => () => ({ mutateAsync: mockLaunch, isPending: false })
);
jest.mock('api/phase_main_analysis/useAddPhaseMainAnalysis', () => () => ({
  mutateAsync: jest.fn(),
  isPending: false,
}));
jest.mock('api/analysis_tags/useAddAnalysisTag', () => () => ({
  mutateAsync: jest.fn(),
  isPending: false,
}));
jest.mock('api/phase_auto_tags/useInvalidateAutoTags', () => () => jest.fn());

const fullPlan = { analysis: true, advancedAutotagging: true };

const renderModal = ({
  plan = fullPlan,
  onLaunched = jest.fn(),
}: { plan?: AutoTagPlan; onLaunched?: () => void } = {}) =>
  render(
    <AutoTagModal
      phaseId="phase"
      participationMethod="ideation"
      inputTerm="idea"
      analysisId="analysis"
      autoTags={[]}
      plan={plan}
      onLaunched={onLaunched}
      onClose={jest.fn()}
    />
  );

const method = (name: RegExp) => screen.getByRole('radio', { name });

describe('AutoTagModal', () => {
  beforeEach(() => mockLaunch.mockReset());

  it('with AI analysis alone, offers By label only, as the AI analysis does', () => {
    renderModal({ plan: { analysis: true, advancedAutotagging: false } });

    expect(method(/By label/)).not.toHaveAttribute('aria-disabled');
    expect(method(/Fully automated/)).toHaveAttribute('aria-disabled', 'true');
    expect(method(/By example/)).toHaveAttribute('aria-disabled', 'true');
    expect(method(/Sentiment/)).toHaveAttribute('aria-disabled', 'true');
    // The first method it can run is picked.
    expect(method(/By label/)).toBeChecked();
  });

  it('offers Platform tags whether or not the project has tags', () => {
    renderModal();

    expect(method(/Platform tags/)).not.toHaveAttribute('aria-disabled');
  });

  it('launches on the main analysis and says a run started', async () => {
    const onLaunched = jest.fn();
    mockLaunch.mockResolvedValue(undefined);
    renderModal({ onLaunched });

    await userEvent.click(screen.getByRole('button', { name: 'Launch' }));

    await waitFor(() => expect(onLaunched).toHaveBeenCalled());
    expect(mockLaunch).toHaveBeenCalledWith({
      analysisId: 'analysis',
      autoTaggingMethod: 'nlp_topic',
      tagsIds: undefined,
    });
  });
});
