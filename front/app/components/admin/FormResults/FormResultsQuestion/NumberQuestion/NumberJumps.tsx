import React from 'react';

import { Box, BoxProps, Text } from '@citizenlab/cl2-component-library';

import { LogicConfig, ResultUngrouped } from 'api/survey_results/types';

import LogicIcon from 'components/admin/FormResults/LogicIcon';
import surveyBarsMessages from 'components/admin/Graphs/SurveyBars/messages';

import { useIntl } from 'utils/cl-intl';
import { singleCondition } from 'utils/formLogic/conditions';
import { Group, Operator } from 'utils/formLogic/types';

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

const isComparison = (op: Operator): op is keyof typeof COMPARISON_MESSAGES =>
  op in COMPARISON_MESSAGES;

// A number question has no answers to list, so its jumps are listed in the
// order respondents follow them, each with its logic icon.
const NumberJumps = ({ result, logicConfig, ...props }: Props & BoxProps) => {
  const { formatMessage, formatNumber } = useIntl();

  // Only jumps with a single condition, on this question, get a label.
  const label = (group: Group) => {
    const condition = singleCondition(group);
    if (!condition) return undefined;
    const { op, value } = condition;
    if (op === 'present') return formatMessage(messages.anyAnswer);
    if (op === 'absent') return formatMessage(surveyBarsMessages.noAnswer);
    if (!isComparison(op) || typeof value !== 'number') {
      return undefined;
    }
    return formatMessage(COMPARISON_MESSAGES[op], {
      number: formatNumber(value),
    });
  };

  if (!logicConfig) return null;

  const jumps = logicConfig
    .questionJumps(result.customFieldId)
    .flatMap((jump) => {
      const text = label(jump.when);
      return text ? [{ text, jump }] : [];
    });

  if (jumps.length === 0) return null;

  return (
    <Box display="flex" flexWrap="wrap" gap="8px 32px" mt="12px" {...props}>
      {jumps.map(({ text, jump }) => (
        <Box key={jump.ref} display="flex" alignItems="center">
          <Text variant="bodyS" color="textSecondary" m="0">
            {text}
          </Text>
          <LogicIcon
            logicFilterId={jump.ref}
            logicConfig={logicConfig}
            fieldLogic={jump}
            type="rule"
            ml="4px"
          />
        </Box>
      ))}
    </Box>
  );
};

export default NumberJumps;
