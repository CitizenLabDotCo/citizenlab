import usePhase from 'api/phases/usePhase';
import usePhases from 'api/phases/usePhases';

import { useIntl } from 'utils/cl-intl';
import { useParams } from 'utils/router';

import messages from './messages';

/**
 * Whether the listed phase's inputs go to the Deleted bin when deleted, and
 * the words that say so. The server leaves voting options out of the bin, so
 * an idea also in a voting phase is deleted at once.
 */
const useBin = () => {
  const { formatMessage } = useIntl();
  const { projectId, phaseId } = useParams({ strict: false });
  const { data: phase } = usePhase(phaseId);
  const { data: phases } = usePhases(projectId);
  const method = phase?.data.attributes.participation_method;
  const canBin = method === 'ideation' || method === 'proposals';
  const hasVotingPhase = !!phases?.data.some(
    (item) => item.attributes.participation_method === 'voting'
  );

  const binExplanation = (count: number) =>
    [
      formatMessage(messages.binExplanation, { count }),
      method === 'ideation' &&
        hasVotingPhase &&
        formatMessage(messages.binVotingNote),
    ]
      .filter(Boolean)
      .join(' ');

  return { canBin, binExplanation };
};

export default useBin;
