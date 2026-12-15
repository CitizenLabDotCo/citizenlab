import React from 'react';

import { Box, Text } from '@citizenlab/cl2-component-library';

import { LogicConfig } from 'api/survey_results/types';

import useLocalize from 'hooks/useLocalize';

import LogicIcon from 'components/admin/FormResults/LogicIcon';
import { jumpForAnswer } from 'components/admin/FormResults/resultsLogic';
import surveyBarsMessages from 'components/admin/Graphs/SurveyBars/messages';

import { useIntl } from 'utils/cl-intl';
import { isLeaf } from 'utils/formLogic/conditions';

import { LinearScaleMultilocs } from './utils';

type Props = {
  questionId: string;
  statementId?: string;
  scale: LinearScaleMultilocs[];
  logicConfig?: LogicConfig;
};

// The answers to one statement that jump to another page, each with its logic
// icon: the scale values as their columns are labelled, then no answer.
const StatementJumps = ({
  questionId,
  statementId,
  scale,
  logicConfig,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();

  if (!logicConfig || !statementId) return null;

  const statementJumps = logicConfig
    .questionJumps(questionId)
    .filter(({ when }) => isLeaf(when) && when.statement === statementId);
  const answers = [...scale, null];
  const jumps = answers.flatMap((answer) => {
    const jump = jumpForAnswer(
      statementJumps,
      questionId,
      answer ? { [statementId]: answer.value } : undefined
    );
    if (!jump?.nextPageNumber) return [];

    const label = answer
      ? localize(answer.label) || answer.value.toString()
      : formatMessage(surveyBarsMessages.noAnswer);
    return [{ id: `${answer?.value ?? 'none'}`, label, jump }];
  });

  if (jumps.length === 0) return null;

  return (
    <Box display="flex" flexDirection="column" gap="4px" mt="8px">
      {jumps.map(({ id, label, jump }) => (
        <Box key={id} display="flex" alignItems="center">
          <Text variant="bodyXs" color="textSecondary" m="0">
            {label}
          </Text>
          <LogicIcon
            logicFilterId={jump.ref}
            logicConfig={logicConfig}
            fieldLogic={jump}
            type="option"
            ml="4px"
          />
        </Box>
      ))}
    </Box>
  );
};

export default StatementJumps;
