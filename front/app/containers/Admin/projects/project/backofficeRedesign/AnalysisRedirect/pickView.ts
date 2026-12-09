import { PhaseView } from '../Phase/usePhaseViews';

/**
 * The phase view an AI analysis link lands on. An analysis of one survey
 * question shows its summaries next to that question in Insights; any other
 * analysis, or a link to one input, lands in Manage. Falls back to the other
 * view when the phase lacks the preferred one.
 */
export const pickView = (
  views: PhaseView[],
  {
    perQuestion,
    selectedInputId,
  }: { perQuestion: boolean; selectedInputId?: string }
) => {
  const manage = views.find((view) => view.key === 'manage');
  const insights = views.find((view) => view.key === 'insights');

  return perQuestion && !selectedInputId
    ? insights ?? manage
    : manage ?? insights;
};
