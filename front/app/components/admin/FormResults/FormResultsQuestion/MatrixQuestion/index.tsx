import React from 'react';

import {
  Box,
  Table,
  Tbody,
  Text,
  Th,
  Thead,
  Tooltip,
  Tr,
} from '@citizenlab/cl2-component-library';

import { LogicConfig, ResultUngrouped } from 'api/survey_results/types';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import StatementJumps from './StatementJumps';
import {
  getPrimaryColourByPercentage,
  getLinearScaleLabelsArray,
  getPercentage,
  getStatementsWithResultsArray,
  StickyTd,
  StyledTd,
} from './utils';

type Props = {
  result: ResultUngrouped;
  logicConfig?: LogicConfig;
};

const MatrixQuestion = ({ result, logicConfig }: Props) => {
  const locale = useLocale();
  const { formatMessage } = useIntl();

  // Create arrays for the statements & answers and linear scale
  // labels so they are easier to work with.
  const statementsWithResults = getStatementsWithResultsArray(result);
  const linearScaleLabels = getLinearScaleLabelsArray(result);

  return (
    <Box overflowX="auto">
      <Table borderSpacing="4px 4px" display="block">
        <Thead>
          <Tr>
            <Th borderBottom="none !important" />
            {linearScaleLabels.map((linearScaleMultiloc) => (
              <Th
                width="60px"
                minWidth="60px"
                borderBottom="none !important"
                key={linearScaleMultiloc.value}
              >
                <Text m="0px" fontSize="s">
                  {linearScaleMultiloc.label[locale]}
                </Text>
              </Th>
            ))}
          </Tr>
        </Thead>

        <Tbody>
          {statementsWithResults.map((statementWithResult) => (
            <Tr key={statementWithResult.statementKey}>
              <StickyTd>
                <Box
                  display="flex"
                  flexDirection="column"
                  justifyContent="center"
                  minHeight="80px"
                >
                  <Text m="0px" fontSize="s">
                    {statementWithResult.statementMultiloc[locale]}
                  </Text>
                  <StatementJumps
                    questionId={result.customFieldId}
                    statementId={statementWithResult.statementId}
                    scale={linearScaleLabels}
                    logicConfig={logicConfig}
                  />
                </Box>
              </StickyTd>
              <>
                {linearScaleLabels.map((linearScaleLabel) => {
                  // Get percentage of respondents who chose this value
                  const percentage = getPercentage(
                    statementWithResult,
                    linearScaleLabel
                  );

                  // Get # of respondents who chose this value
                  const respondentCount = statementWithResult.answers.find(
                    (answer) => answer.answer === linearScaleLabel.value
                  )?.count;

                  return (
                    <StyledTd
                      key={linearScaleLabel.value}
                      background={getPrimaryColourByPercentage(percentage)}
                    >
                      <Box display="flex" justifyContent="center">
                        <Tooltip
                          content={formatMessage(messages.respondentsTooltip, {
                            respondentCount: respondentCount || 0,
                          })}
                        >
                          <Text
                            as="span"
                            my="auto"
                            fontSize="s"
                            color={percentage >= 75 ? 'white' : 'textPrimary'}
                          >
                            {`${percentage}%`}
                          </Text>
                        </Tooltip>
                      </Box>
                    </StyledTd>
                  );
                })}
              </>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </Box>
  );
};

export default MatrixQuestion;
