import React from 'react';

import {
  Badge,
  Box,
  colors,
  Text,
  Tooltip,
} from '@citizenlab/cl2-component-library';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

// Marks a question or page with a display condition: only the respondents
// whose answers matched it saw it.
const ShownForSomeAnswers = ({ type }: { type: 'question' | 'page' }) => {
  const { formatMessage } = useIntl();

  return (
    <Tooltip
      theme="dark"
      placement="bottom-start"
      maxWidth="300px"
      content={formatMessage(
        type === 'page'
          ? messages.shownForSomeAnswersPageTooltip
          : messages.shownForSomeAnswersQuestionTooltip
      )}
    >
      <Box
        display="inline-flex"
        tabIndex={0}
        data-cy="e2e-shown-for-some-answers"
      >
        <Badge className="inverse" color={colors.teal100}>
          <Text
            color="teal700"
            py="0px"
            my="0px"
            fontSize="xs"
            fontWeight="bold"
          >
            {formatMessage(messages.shownForSomeAnswers)}
          </Text>
        </Badge>
      </Box>
    </Tooltip>
  );
};

export default ShownForSomeAnswers;
