import React, { ReactNode } from 'react';

import { Box, Icon, Text, colors } from '@citizenlab/cl2-component-library';

import { ReportEdit } from 'api/report_edits/types';

import Avatar from 'components/Avatar';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  edit: ReportEdit;
  // "Today", "Yesterday" or a date: the day of the entry's last change.
  dayLabel: string;
  byCurrentUser: boolean;
}

const AVATAR_SIZE = 28;

const strong = (chunks: ReactNode) => <strong>{chunks}</strong>;

const Entry = ({ edit, dayLabel, byCurrentUser }: Props) => {
  const { formatMessage, formatTime } = useIntl();
  const { source, kind, started_at, ended_at, user_name } = edit.attributes;
  const byAi = source === 'ai';
  const name = user_name ?? formatMessage(messages.deletedUser);

  const start = formatTime(started_at);
  const end = formatTime(ended_at);

  const whatMessage = () => {
    if (byAi) {
      return kind === 'generation'
        ? messages.generatedByAi2
        : messages.editedByAi;
    }
    if (kind === 'details') {
      return byCurrentUser
        ? messages.detailsEditedByYou
        : messages.detailsEditedByUser;
    }
    if (kind === 'data_refresh') {
      return byCurrentUser
        ? messages.dataRefreshedByYou
        : messages.dataRefreshedByUser;
    }
    return byCurrentUser ? messages.editedByYou : messages.editedByUser;
  };

  return (
    <Box
      as="li"
      display="flex"
      gap="12px"
      py="16px"
      borderBottom={`1px solid ${colors.divider}`}
    >
      {/* The AI's icon takes the space of an avatar, so the text lines up. */}
      <Box
        display="flex"
        flexShrink={0}
        alignItems="center"
        justifyContent="center"
        w={`${AVATAR_SIZE}px`}
        h={`${AVATAR_SIZE}px`}
      >
        {byAi ? (
          <Icon name="stars" width="20px" height="20px" fill={colors.primary} />
        ) : (
          <Avatar
            userId={edit.relationships.user.data?.id ?? null}
            size={AVATAR_SIZE}
          />
        )}
      </Box>
      <Box>
        <Text m="0" color="textPrimary">
          <FormattedMessage {...whatMessage()} values={{ name, b: strong }} />
        </Text>
        {byAi && (
          <Text m="0" fontSize="s" color="textSecondary">
            {byCurrentUser
              ? formatMessage(messages.requestedByYou)
              : formatMessage(messages.requestedByUser, { name })}
          </Text>
        )}
        <Text m="0" fontSize="s" color="textSecondary">
          {start === end
            ? formatMessage(messages.dayAndTime, { day: dayLabel, time: end })
            : formatMessage(messages.dayAndTimeRange, {
                day: dayLabel,
                start,
                end,
              })}
        </Text>
      </Box>
    </Box>
  );
};

export default Entry;
