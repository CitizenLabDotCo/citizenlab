import React from 'react';

import { Box, BoxProps, Text } from '@citizenlab/cl2-component-library';

import {
  LogicConfig,
  OptionLogic,
  ResultUngrouped,
} from 'api/survey_results/types';

import LogicIcon from 'components/admin/FormResults/LogicIcon';
import surveyBarsMessages from 'components/admin/Graphs/SurveyBars/messages';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

type Props = {
  result: ResultUngrouped;
  logicConfig?: LogicConfig;
};

const COMPARISON_MESSAGES = {
  lt: messages.lessThan,
  lte: messages.atMost,
  gt: messages.moreThan,
  gte: messages.atLeast,
  eq: messages.equalTo,
};

// A number question has no answers to list, so its jumps are listed in the
// order respondents follow them, each with its logic icon.
const NumberJumps = ({ result, logicConfig, ...props }: Props & BoxProps) => {
  const { formatMessage, formatNumber } = useIntl();

  const label = ({ op, value }: OptionLogic) => {
    if (op === 'present') return formatMessage(messages.anyAnswer);
    if (op === 'absent') return formatMessage(surveyBarsMessages.noAnswer);
    if (!op || value === undefined) return undefined;
    return formatMessage(COMPARISON_MESSAGES[op], {
      number: formatNumber(value),
    });
  };

  if (!logicConfig) return null;

  const jumps = Object.values(result.logic?.answer ?? {}).flatMap((logic) => {
    const text = label(logic);
    return logic.id && logic.nextPageNumber && text
      ? [{ id: logic.id, text, logic }]
      : [];
  });

  if (jumps.length === 0) return null;

  return (
    <Box display="flex" flexWrap="wrap" gap="8px 32px" mt="12px" {...props}>
      {jumps.map(({ id, text, logic }) => (
        <Box key={id} display="flex" alignItems="center">
          <Text variant="bodyS" color="textSecondary" m="0">
            {text}
          </Text>
          <LogicIcon
            logicFilterId={id}
            logicConfig={logicConfig}
            fieldLogic={logic}
            type="rule"
            ml="4px"
          />
        </Box>
      ))}
    </Box>
  );
};

export default NumberJumps;
