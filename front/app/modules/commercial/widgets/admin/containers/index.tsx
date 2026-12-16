import React, { useState } from 'react';

import { Box, colors } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { SectionTitle, SectionDescription } from 'components/admin/Section';
import GoBackButton from 'components/UI/GoBackButton';
import Tabs from 'components/UI/Tabs';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import clHistory from 'utils/cl-router/history';

import messages from '../messages';

import IdeasWidget from './WidgetBuilder/IdeasWidget';
import ProjectsWidget from './WidgetBuilder/ProjectsWidget';
import SurveyWidget from './WidgetBuilder/SurveyWidget';

const StyledTabs = styled(Tabs)`
  margin-bottom: 20px;
`;

type WidgetTab = 'ideas' | 'projects' | 'survey';

const AdminSettingsWidgets = () => {
  const { formatMessage } = useIntl();
  const [selectedTab, setSelectedTab] = useState<WidgetTab>('ideas');
  const surveyWidgetEnabled = useFeatureFlag({ name: 'survey_widget' });
  const communityMonitorEnabled = useFeatureFlag({ name: 'community_monitor' });

  const goBack = () => {
    clHistory.goBack();
  };

  const tabItems = [
    {
      name: 'ideas',
      label: formatMessage(messages.tabIdeas),
      className: 'intercom-admin-widget-tab-ideas',
    },
    {
      name: 'projects',
      label: formatMessage(messages.tabProjects),
      className: 'intercom-admin-widget-tab-projects',
    },
    // The survey widget shows a question of the Community Monitor.
    ...(surveyWidgetEnabled && communityMonitorEnabled
      ? [
          {
            name: 'survey',
            label: formatMessage(messages.tabCommunityMonitor),
            className: 'intercom-admin-widget-tab-survey',
          },
        ]
      : []),
  ];

  return (
    <>
      <Box w="100%">
        <GoBackButton onClick={goBack} />
      </Box>
      <SectionTitle>
        <FormattedMessage {...messages.titleWidgets} />
      </SectionTitle>
      <SectionDescription>
        <FormattedMessage {...messages.subtitleWidgets} />
      </SectionDescription>
      <StyledTabs
        items={tabItems}
        selectedValue={selectedTab}
        onClick={(name) => setSelectedTab(name as WidgetTab)}
      />
      <Box background={colors.white} p="40px">
        {selectedTab === 'ideas' && <IdeasWidget />}
        {selectedTab === 'projects' && <ProjectsWidget />}
        {selectedTab === 'survey' && <SurveyWidget />}
      </Box>
    </>
  );
};

export default AdminSettingsWidgets;
