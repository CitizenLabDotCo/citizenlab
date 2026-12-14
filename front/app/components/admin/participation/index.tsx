import React from 'react';

import { Box, colors } from '@citizenlab/cl2-component-library';
import { ITab } from 'typings';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import Audience from 'containers/Admin/projects/project/backofficeRedesign/Audience';
import RedesignedDemographics from 'containers/Admin/projects/project/backofficeRedesign/Audience/Demographics';
import Participants from 'containers/Admin/projects/project/backofficeRedesign/Audience/Participants';
import RedesignedTraffic from 'containers/Admin/projects/project/backofficeRedesign/Audience/Traffic';
import ProjectTraffic from 'containers/Admin/projects/project/traffic';

import NavigationTabs, { Tab } from 'components/admin/NavigationTabs';

import { useIntl } from 'utils/cl-intl';
import { isTopBarNavActive } from 'utils/helperUtils';
import { useLocation, useParams } from 'utils/router';
import { defaultAdminCardPadding } from 'utils/styleConstants';

import Demographics from './Demographics';
import messages from './messages';
import Users from './Users';

const ProjectParticipation = () => {
  const { projectId } = useParams({ strict: false }) as { projectId: string };
  const { pathname } = useLocation();
  const { formatMessage } = useIntl();
  const { data: appConfiguration } = useAppConfiguration();
  const redesigned = useProjectBackofficeRedesign();

  const basePath = `/admin/projects/${projectId}/audience`;

  const privateAttributesInExport =
    appConfiguration?.data.attributes.settings.core
      .private_attributes_in_export !== false;

  const participantsTab: ITab[] = privateAttributesInExport
    ? [
        {
          name: 'participants',
          label: formatMessage(messages.participantsTab),
          url: basePath,
        },
      ]
    : [];

  const tabs: ITab[] = [
    ...participantsTab,
    {
      name: 'demographics',
      label: formatMessage(messages.demographicsTab),
      url: `${basePath}/demographics`,
    },
    {
      name: 'traffic',
      label: formatMessage(messages.trafficTab),
      url: `${basePath}/traffic`,
    },
  ];

  // Find the active tab based on current pathname
  const activeTab =
    tabs.find((tab) => isTopBarNavActive(basePath, pathname, tab.url)) ||
    tabs[0];

  if (redesigned) {
    // Keyed by project, so a selection or date range does not carry over to
    // the next project.
    const contentOf = (name: string) => {
      if (name === 'participants') {
        return <Participants key={projectId} projectId={projectId} />;
      }

      return name === 'demographics' ? (
        <RedesignedDemographics key={projectId} projectId={projectId} />
      ) : (
        <RedesignedTraffic key={projectId} projectId={projectId} />
      );
    };

    return (
      <Audience
        tabs={tabs.map((tab) => ({ ...tab, content: contentOf(tab.name) }))}
        activeTab={{ ...activeTab, content: contentOf(activeTab.name) }}
      />
    );
  }

  return (
    <Box p="8px 24px 24px 24px">
      <Box background={colors.white}>
        <Box position="sticky" top="0" background={colors.white} zIndex="1">
          <NavigationTabs position="relative">
            {tabs.map(({ url, label, name }) => (
              <Tab
                key={name}
                label={label}
                url={url}
                active={isTopBarNavActive(basePath, pathname, url)}
              />
            ))}
          </NavigationTabs>
        </Box>
        <Box p={`${defaultAdminCardPadding}px`}>
          {activeTab.name === 'participants' && <Users />}
          {activeTab.name === 'demographics' && <Demographics />}
          {activeTab.name === 'traffic' && <ProjectTraffic />}
        </Box>
      </Box>
    </Box>
  );
};

export default ProjectParticipation;
