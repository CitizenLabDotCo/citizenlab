import React from 'react';

import Tooltip, { TooltipTarget } from 'design-system/Tooltip';

import useAnswerTime from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/useAnswerTime';
import useInputTermLabels from 'containers/Admin/projects/project/backofficeRedesign/InputManager/useInputTermLabels';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  // How many inputs the summary read, of how many.
  readCount: number;
  total: number;
  generatedAt: string;
}

// What the AI summary read and when it was made, as under a chat answer.
const SummaryReadLine = ({ readCount, total, generatedAt }: Props) => {
  const { formatMessage } = useIntl();
  const { termCount } = useInputTermLabels();
  const { time, fullTime } = useAnswerTime(generatedAt);
  const values = { count: readCount, countLabel: termCount(total), time };

  return (
    <Tooltip content={fullTime}>
      <TooltipTarget>
        {formatMessage(
          readCount >= total ? messages.readAll : messages.readSome,
          values
        )}
      </TooltipTarget>
    </Tooltip>
  );
};

export default SummaryReadLine;
