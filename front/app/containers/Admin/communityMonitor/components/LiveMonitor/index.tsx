import React from 'react';

import { Box, Button, Title } from '@citizenlab/cl2-component-library';

import useCommunityMonitorProject from 'api/community_monitor/useCommunityMonitorProject';

import { useIntl } from 'utils/cl-intl';
import clHistory from 'utils/cl-router/history';

import messages from '../../messages';
import ViewSurveyButton from '../ViewSurveyButton';

import CommunityMonitorUpsell from './components/CommunityMonitorUpsell';
import FormResults from './components/FormResults';
import HealthScoreWidget from './components/HealthScoreWidget';
import QuarterlyDatePicker from './components/QuarterlyDatePicker';

const LiveMonitor = () => {
  const { formatMessage } = useIntl();
  const { data: project, isError, isLoading } = useCommunityMonitorProject({});
  const projectId = project?.data.id;
  const phaseId = project?.data.relationships.current_phase?.data?.id;

  if (isLoading) {
    return null;
  }

  if (isError) {
    return <CommunityMonitorUpsell />;
  }

  return (
    <Box mt="48px">
      <Box display="flex" justifyContent="space-between">
        <Box display="flex" alignItems="center" gap="16px">
          <Title color="primary">
            {formatMessage(messages.communityMonitorLabel)}
          </Title>
        </Box>

        <Box display="flex" gap="16px">
          <QuarterlyDatePicker />
          {/* PROTOTYPE */}
          <Button
            buttonStyle="secondary-outlined"
            icon="link"
            iconSize="20px"
            py="4px"
            px="8px"
            onClick={() => clHistory.push('/admin/community-monitor/share')}
          >
            Share
          </Button>
          <ViewSurveyButton buttonStyle="admin-dark" py="4px" px="8px" />
        </Box>
      </Box>

      <Box display="flex">
        <HealthScoreWidget phaseId={phaseId} />
      </Box>
      <FormResults projectId={projectId} phaseId={phaseId} />
    </Box>
  );
};

export default LiveMonitor;
