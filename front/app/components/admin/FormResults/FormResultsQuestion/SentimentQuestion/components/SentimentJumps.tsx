import React from 'react';

import { Box, BoxProps, Text } from '@citizenlab/cl2-component-library';

import {
  LogicConfig,
  ResultGrouped,
  ResultUngrouped,
} from 'api/survey_results/types';

import useLocalize from 'hooks/useLocalize';

import LogicIcon from 'components/admin/FormResults/LogicIcon';
import surveyBarsMessages from 'components/admin/Graphs/SurveyBars/messages';

import { useIntl } from 'utils/cl-intl';

type Props = {
  result: ResultUngrouped | ResultGrouped;
  logicConfig?: LogicConfig;
};

// The sentiment bar has no place per answer, so the answers that jump to
// another page are listed below it, each with its logic icon.
const SentimentJumps = ({
  result,
  logicConfig,
  ...props
}: Props & BoxProps) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();

  if (!logicConfig || result.grouped) return null;

  const jumps = (result.answers ?? []).flatMap(({ answer }) => {
    const logic = result.logic?.answer?.[answer ?? 'no_answer'];
    if (!logic?.id || !logic.nextPageNumber) return [];

    const label =
      answer === null
        ? formatMessage(surveyBarsMessages.noAnswer)
        : localize(result.multilocs?.answer[answer]?.title_multiloc) ||
          answer.toString();
    return [{ id: logic.id, label, logic }];
  });

  if (jumps.length === 0) return null;

  return (
    <Box
      display="flex"
      flexWrap="wrap"
      gap="8px 32px"
      mt="12px"
      data-cy="e2e-sentiment-jumps"
      {...props}
    >
      {jumps.map(({ id, label, logic }) => (
        <Box key={id} display="flex" alignItems="center">
          <Text variant="bodyS" color="textSecondary" m="0">
            {label}
          </Text>
          <LogicIcon
            logicFilterId={id}
            logicConfig={logicConfig}
            fieldLogic={logic}
            type="option"
            ml="4px"
          />
        </Box>
      ))}
    </Box>
  );
};

export default SentimentJumps;
