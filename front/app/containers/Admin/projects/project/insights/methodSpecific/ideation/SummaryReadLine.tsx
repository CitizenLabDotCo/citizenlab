import React from 'react';

import Tooltip, { TooltipTarget } from 'design-system/Tooltip';

import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';
import { ParticipationMethod } from 'api/phases/types';

import useAnswerTime from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/useAnswerTime';
import useInputTermLabels from 'containers/Admin/projects/project/backofficeRedesign/InputManager/useInputTermLabels';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { readLineMessage } from './readLine';

interface Props {
  projectId: string;
  phaseId: string;
  participationMethod: ParticipationMethod;
  // How many inputs the summary read.
  readCount: number;
  // Null on summaries made before the time of their text was kept; those were
  // written when they were created.
  generatedAt: string | null;
  createdAt: string;
}

// What the AI summary read, of the phase's inputs as Manage lists them, and
// when it was made, as under a chat answer.
const SummaryReadLine = ({
  projectId,
  phaseId,
  participationMethod,
  readCount,
  generatedAt,
  createdAt,
}: Props) => {
  const { formatMessage } = useIntl();
  const { termCount } = useInputTermLabels();
  const { time, isJustNow, fullTime } = useAnswerTime(
    generatedAt ?? createdAt
  );
  // The scope of Manage's own count, so the count is shared with it.
  const { data: counts } = useIdeasFilterCounts(
    participationMethod === 'proposals'
      ? { projects: [projectId], phase: phaseId }
      : { projects: [projectId], phase: phaseId, transitive: true }
  );

  if (!counts) return null;

  const total = counts.data.attributes.total;

  return (
    <Tooltip content={fullTime}>
      <TooltipTarget>
        {formatMessage(readLineMessage(readCount, total), {
          count: readCount,
          countLabel: termCount(total),
          // Inside the sentence: "Updated just now".
          time: isJustNow ? formatMessage(messages.justNowInSentence) : time,
        })}
      </TooltipTarget>
    </Tooltip>
  );
};

export default SummaryReadLine;
