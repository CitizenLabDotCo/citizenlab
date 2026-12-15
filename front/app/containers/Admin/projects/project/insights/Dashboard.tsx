import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { IPhaseData } from 'api/phases/types';

import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import PageBreakBox from 'components/admin/ContentBuilder/Widgets/PageBreakBox';

import AutoInsightsCard from './autoInsights/AutoInsightsCard';
import DemographicsSection from './demographics/DemographicsSection';
import MethodSpecificInsights from './methodSpecific/MethodSpecificInsights';
import ParticipantsTimeline from './ParticipantsTimeline';
import ParticipationMetrics from './participationMetrics/ParticipationMetrics';

interface Props {
  phase: IPhaseData;
  hasAutoInsights: boolean;
  // Shows a chat beside the dashboard, for a finding's summary.
  openChat?: (chatId: string) => void;
}

// The phase's numbers and charts, top to bottom.
const Dashboard = ({ phase, hasAutoInsights, openChat }: Props) => {
  const redesigned = useProjectBackofficeRedesign();

  return (
    <Box
      display="flex"
      flexDirection="column"
      gap={redesigned ? '14px' : '16px'}
      pt="16px"
    >
      <PageBreakBox>
        <ParticipationMetrics phase={phase} />
      </PageBreakBox>

      <PageBreakBox>
        <ParticipantsTimeline phase={phase} />
      </PageBreakBox>

      {!redesigned && <DemographicsSection phase={phase} />}

      <PageBreakBox>
        <MethodSpecificInsights
          phaseId={phase.id}
          participationMethod={phase.attributes.participation_method}
        />
      </PageBreakBox>

      {hasAutoInsights && (
        <AutoInsightsCard phase={phase} openChat={openChat} />
      )}

      {redesigned && <DemographicsSection phase={phase} />}
    </Box>
  );
};

export default Dashboard;
