import React from 'react';

import {
  Accordion,
  Box,
  colors,
  BoxProps,
} from '@citizenlab/cl2-component-library';

import {
  LogicConfig,
  ResultGrouped,
  ResultUngrouped,
} from 'api/survey_results/types';

import { legendColors } from 'components/admin/Graphs/legendColors';
import { DEFAULT_CATEGORICAL_COLORS } from 'components/admin/Graphs/styling';

import Comments from './components/Comments';
import GroupedSentimentScore from './components/GroupedSentimentScore/GroupedSentimentScore';
import SentimentJumps from './components/SentimentJumps';
import SentimentResultTitle from './components/SentimentResultTitle';

type Props = {
  result: ResultUngrouped | ResultGrouped;
  showAnalysis?: boolean;
  legendLabels?: string[];
  logicConfig?: LogicConfig;
};

const SentimentQuestion = ({
  result,
  showAnalysis,
  legendLabels,
  logicConfig,
  ...props
}: Props & BoxProps) => {
  const { textResponses } = result;
  const groupColors = result.grouped
    ? legendColors(result.legend, DEFAULT_CATEGORICAL_COLORS)
    : [];

  const textResponsesCount = textResponses?.length || 0;
  const hasTextResponses = textResponsesCount > 0;

  // Don't show an accordion if there are no text responses
  if (!hasTextResponses && !showAnalysis) {
    return (
      <Box
        mb="20px"
        p="16px"
        pr="52px"
        background={colors.white}
        border={`1px solid ${colors.borderLight}`}
        borderRadius="4px"
        className="e2e-sentiment-question"
        {...props}
      >
        <SentimentResultTitle
          result={result}
          textResponsesCount={textResponsesCount}
        />
        <SentimentJumps result={result} logicConfig={logicConfig} px="8px" />
        {result.grouped && (
          <>
            {result.legend.map((groupKey, index) => (
              <GroupedSentimentScore
                key={groupKey}
                result={result}
                groupKey={groupKey}
                color={groupColors[index]}
                label={legendLabels?.[index] || groupKey}
              />
            ))}
          </>
        )}
      </Box>
    );
  }

  // Otherwise, show an accordion with the text responses in the body
  return (
    <Box
      mb="20px"
      background={colors.white}
      borderRadius="4px"
      {...props}
      className="e2e-sentiment-question"
    >
      <Accordion
        borderRadius="4px"
        title={
          <SentimentResultTitle
            result={result}
            textResponsesCount={textResponsesCount}
          />
        }
        border={`1px solid ${colors.borderLight}`}
        px="12px"
        py="16px"
      >
        {textResponses && (
          <Comments
            customFieldId={result.customFieldId}
            textResponses={textResponses}
            showAnalysis={showAnalysis}
          />
        )}
      </Accordion>
      <SentimentJumps result={result} logicConfig={logicConfig} px="20px" />
      {result.grouped && (
        <>
          {result.legend.map((groupKey, index) => (
            <GroupedSentimentScore
              key={groupKey}
              result={result}
              groupKey={groupKey}
              color={groupColors[index]}
              label={legendLabels?.[index] || groupKey}
            />
          ))}
        </>
      )}
    </Box>
  );
};

export default SentimentQuestion;
