import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { LogicConfig, ResultUngrouped } from 'api/survey_results/types';

import NumberJumps from './NumberJumps';
import NumberResponses from './NumberResponses';

interface Props {
  numberResponses: { answer: number }[];
  result?: ResultUngrouped;
  logicConfig?: LogicConfig;
}

const NumberQuestion = ({ numberResponses, result, logicConfig }: Props) => {
  return (
    <>
      <Box display="flex" gap="24px" mt="20px">
        <Box flex="1">
          <NumberResponses numberResponses={numberResponses} />
        </Box>
      </Box>
      {result && <NumberJumps result={result} logicConfig={logicConfig} />}
    </>
  );
};

export default NumberQuestion;
