import React from 'react';

import { Box, Icon, Text, colors } from '@citizenlab/cl2-component-library';

import { IPhaseData } from 'api/phases/types';

import { FormattedMessage } from 'utils/cl-intl';
import Link from 'utils/cl-router/Link';

import messages from './messages';

// Fixed, so the screen's columns can leave room for it.
export const INPUT_MANAGER_NOTICE_HEIGHT = 44;

type Props = {
  phase: IPhaseData;
};

/**
 * Points managers from the AI analysis screen to the input manager, where its
 * tags, Ask AI and AI tag suggestions now live.
 */
const InputManagerNotice = ({ phase }: Props) => {
  const params = {
    projectId: phase.relationships.project.data.id,
    phaseId: phase.id,
  };

  const manageLink =
    phase.attributes.participation_method === 'proposals' ? (
      <Link
        to="/admin/projects/$projectId/phases/$phaseId/proposals"
        params={params}
      >
        <FormattedMessage {...messages.manage} />
      </Link>
    ) : (
      <Link
        to="/admin/projects/$projectId/phases/$phaseId/ideas"
        params={params}
      >
        <FormattedMessage {...messages.manage} />
      </Link>
    );

  const insightsLink = (
    <Link
      to="/admin/projects/$projectId/phases/$phaseId/insights"
      params={params}
    >
      <FormattedMessage {...messages.insights} />
    </Link>
  );

  return (
    <Box
      display="flex"
      alignItems="center"
      gap="12px"
      px="20px"
      h={`${INPUT_MANAGER_NOTICE_HEIGHT}px`}
      bgColor={colors.teal100}
    >
      <Icon name="info-outline" fill={colors.teal700} />
      <Text m="0" color="teal700" fontWeight="semi-bold">
        <FormattedMessage
          {...messages.notice}
          values={{ manageLink, insightsLink }}
        />
      </Text>
    </Box>
  );
};

export default InputManagerNotice;
