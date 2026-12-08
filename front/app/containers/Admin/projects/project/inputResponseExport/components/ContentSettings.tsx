import React from 'react';

import { Box, Toggle } from '@citizenlab/cl2-component-library';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from '../messages';

import SectionLabel from './SectionLabel';

type Props = {
  hideUnanswered: boolean;
  onHideUnansweredChange: (hideUnanswered: boolean) => void;
};

// What goes into each respondent's section of the responses PDF.
const ContentSettings = ({ hideUnanswered, onHideUnansweredChange }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <Box mb="24px">
      <Box mb="16px">
        <SectionLabel>
          <FormattedMessage {...messages.contentSectionTitle} />
        </SectionLabel>
      </Box>
      <Toggle
        checked={hideUnanswered}
        onChange={() => onHideUnansweredChange(!hideUnanswered)}
        label={formatMessage(messages.hideUnansweredLabel)}
        description={formatMessage(messages.hideUnansweredDescription)}
      />
    </Box>
  );
};

export default ContentSettings;
