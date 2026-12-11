import { useState } from 'react';

import useInputReviewItems from 'api/input_review_items/useInputReviewItems';
import { IPhaseData } from 'api/phases/types';

import { useFoldTimeline } from '../ParticipationPanelContext';

import useReviewQueueAvailable from './useReviewQueueAvailable';

/**
 * The phase's queue of messages from other channels, and whether its review
 * view is open in place of the list.
 */
const useReviewQueue = (phase: IPhaseData) => {
  const available = useReviewQueueAvailable(phase);
  const foldTimeline = useFoldTimeline();
  const [isOpen, setIsOpen] = useState(false);
  const { data: items } = useInputReviewItems({
    phaseId: phase.id,
    enabled: available,
  });

  return {
    available,
    items,
    isOpen: available && isOpen,
    open: () => {
      foldTimeline();
      setIsOpen(true);
    },
    close: () => setIsOpen(false),
  };
};

export type ReviewQueue = ReturnType<typeof useReviewQueue>;

export default useReviewQueue;
