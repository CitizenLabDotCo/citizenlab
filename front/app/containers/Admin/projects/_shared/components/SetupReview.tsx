import { SetupReviewCard } from 'api/phases/types';
import usePhase from 'api/phases/usePhase';
import useReviewSetupCard from 'api/phases/useReviewSetupCard';

import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import { useParams } from 'utils/router';

export const useSetupReview = (card: SetupReviewCard | undefined) => {
  const redesign = useProjectBackofficeRedesign();
  const enabled = redesign && !!card;
  const { phaseId } = useParams({ strict: false });
  const { data: phase } = usePhase(enabled ? phaseId : undefined);
  const { mutate, isPending, isError } = useReviewSetupCard();
  const reviewed = (phase?.data.attributes.reviewed_setup_cards ?? []).some(
    (reviewedCard) => reviewedCard === card
  );

  return {
    enabled: enabled && !!phase,
    reviewed,
    isError,
    onReview: () => {
      if (!enabled || reviewed || isPending) return;
      if (phase) mutate({ phaseId: phase.data.id, card });
    },
  };
};
