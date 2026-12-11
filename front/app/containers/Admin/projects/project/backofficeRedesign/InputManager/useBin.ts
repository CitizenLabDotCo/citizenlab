import usePhase from 'api/phases/usePhase';
import usePhases from 'api/phases/usePhases';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { useIntl } from 'utils/cl-intl';
import { useParams } from 'utils/router';

import messages from './messages';

/**
 * Whether the listed phase's inputs go to the Deleted bin when deleted, and
 * the words that say so. The server only bins on platforms with the
 * redesigned Manage view turned on, not when it is previewed through the URL.
 * It leaves voting options out of the bin, so an idea also in a voting phase
 * is deleted at once.
 */
const useBin = () => {
  const { formatMessage } = useIntl();
  const { projectId, phaseId } = useParams({ strict: false });
  const { data: phase } = usePhase(phaseId);
  const { data: phases } = usePhases(projectId);
  const method = phase?.data.attributes.participation_method;
  const hasBin = useFeatureFlag({ name: 'project_backoffice_redesign' });
  const canBin = hasBin && (method === 'ideation' || method === 'proposals');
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
