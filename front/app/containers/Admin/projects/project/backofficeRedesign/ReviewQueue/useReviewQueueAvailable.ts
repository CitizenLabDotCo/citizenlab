import { IPhaseData } from 'api/phases/types';

import useAiPlan from '../InputManager/AskAi/useAiPlan';

// Must match InputReviewItem::PARTICIPATION_METHODS on the server.
const METHODS = ['native_survey', 'ideation'];

/** Whether the phase's inputs can come in through the review queue: AI reads
 * every message, so only where AI analysis is on. */
const useReviewQueueAvailable = (phase: IPhaseData) => {
  const { hasAnalysis } = useAiPlan();
  return hasAnalysis && METHODS.includes(phase.attributes.participation_method);
};

export default useReviewQueueAvailable;
