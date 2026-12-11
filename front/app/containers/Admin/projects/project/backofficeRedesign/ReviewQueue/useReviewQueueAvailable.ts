import { IPhaseData } from 'api/phases/types';

import useFeatureFlag from 'hooks/useFeatureFlag';

// Must match InputReviewItem::PARTICIPATION_METHODS on the server.
const METHODS = ['native_survey', 'ideation'];

/** Whether the phase's inputs can come in through the review queue. */
const useReviewQueueAvailable = (phase: IPhaseData) => {
  const enabled = useFeatureFlag({ name: 'input_review_queue' });
  return enabled && METHODS.includes(phase.attributes.participation_method);
};

export default useReviewQueueAvailable;
