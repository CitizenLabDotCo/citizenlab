import React from 'react';

import { Box, Spinner, Text, Title } from '@citizenlab/cl2-component-library';

import useAuthUser from 'api/me/useAuthUser';
import useReportEdits from 'api/report_edits/useReportEdits';

import { useIntl } from 'utils/cl-intl';

import Entry from './Entry';
import messages from './messages';
import { daysAgo, groupByDay } from './utils';

interface Props {
  reportId: string;
}

const History = ({ reportId }: Props) => {
  const { formatMessage, formatDate } = useIntl();
  const { data: edits, isLoading, isError } = useReportEdits(reportId);
  const { data: authUser } = useAuthUser();

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" py="24px">
        <Spinner />
      </Box>
    );
  }

  if (isError || !edits) {
    return (
      <Text m="0" color="textSecondary">
        {formatMessage(messages.loadingFailed)}
      </Text>
    );
  }

  if (edits.data.length === 0) {
    return (
      <Text m="0" color="textSecondary">
        {formatMessage(messages.noChanges)}
      </Text>
    );
  }

  const now = new Date();
  const dayLabel = (day: Date, month: 'long' | 'short') => {
    const age = daysAgo(day, now);
    if (age === 0) return formatMessage(messages.today);
    if (age === 1) return formatMessage(messages.yesterday);

    return formatDate(day, { day: 'numeric', month });
  };

  return (
    <Box>
      {groupByDay(edits.data).map(({ day, edits: dayEdits }) => (
        <Box key={day.toISOString()} mb="24px">
          <Title variant="h6" as="h3" m="0" color="textSecondary">
            {dayLabel(day, 'long')}
          </Title>
          <Box as="ul" m="0" p="0">
            {dayEdits.map((edit) => (
              <Entry
                key={edit.id}
                edit={edit}
                dayLabel={dayLabel(day, 'short')}
                byCurrentUser={
                  !!authUser &&
                  edit.relationships.user.data?.id === authUser.data.id
                }
              />
            ))}
          </Box>
        </Box>
      ))}
      <Text m="0" fontSize="s" color="textSecondary" textAlign="center">
        {formatMessage(messages.lastThirtyDays)}
      </Text>
    </Box>
  );
};

export default History;
