import React, { useMemo } from 'react';

import { Box, Spinner, Text, Title } from '@citizenlab/cl2-component-library';

import useAuthUser from 'api/me/useAuthUser';
import useReportEdits from 'api/report_edits/useReportEdits';

import useInfiniteScroll from 'hooks/useInfiniteScroll';

import LoadingComponents from 'containers/Admin/projects/all/_shared/LoadingComponents';
import loadingMessages from 'containers/Admin/projects/all/_shared/messages';

import { useIntl } from 'utils/cl-intl';

import Entry from './Entry';
import messages from './messages';
import { daysAgo, groupByDay } from './utils';

interface Props {
  reportId: string;
}

const History = ({ reportId }: Props) => {
  const { formatMessage, formatDate } = useIntl();
  const {
    data,
    isLoading,
    isError,
    isFetchingNextPage,
    fetchNextPage,
    hasNextPage,
  } = useReportEdits(reportId);
  const { data: authUser } = useAuthUser();

  const edits = useMemo(
    () => data?.pages.flatMap((page) => page.data),
    [data?.pages]
  );

  const { loadMoreRef } = useInfiniteScroll({
    isLoading: isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    onLoadMore: fetchNextPage,
  });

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

  if (edits.length === 0) {
    return (
      <Text m="0" color="textSecondary">
        {formatMessage(messages.noChanges2)}
      </Text>
    );
  }

  const getSentinelMessage = () => {
    if (isFetchingNextPage) return loadingMessages.loadingMore;
    if (hasNextPage) return loadingMessages.scrollDownToLoadMore;
    return undefined;
  };
  const sentinelMessage = getSentinelMessage();

  const now = new Date();
  const dayLabel = (day: Date, month: 'long' | 'short') => {
    const age = daysAgo(day, now);
    if (age === 0) return formatMessage(messages.today);
    if (age === 1) return formatMessage(messages.yesterday);

    // The history goes back as far as the report does, so an older year is named.
    const year =
      day.getFullYear() === now.getFullYear() ? undefined : 'numeric';
    return formatDate(day, { day: 'numeric', month, year });
  };

  return (
    <Box>
      {groupByDay(edits).map(({ day, edits: dayEdits }) => (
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
      <LoadingComponents
        sentinel={sentinelMessage ? formatMessage(sentinelMessage) : undefined}
        loadMoreRef={loadMoreRef}
        isLoadingNewData={false}
        isFetchingNextPage={isFetchingNextPage}
      />
    </Box>
  );
};

export default History;
