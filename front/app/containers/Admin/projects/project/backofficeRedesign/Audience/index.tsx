import React, { ReactNode } from 'react';

import Button from 'design-system/Button';
import Tabs, { Tab, TabList, TabPanel } from 'design-system/Tabs';

import usersMessages from 'containers/Admin/users/messages';

import { useIntl } from 'utils/cl-intl';
import clHistory from 'utils/cl-router/history';
import { usePermission } from 'utils/permissions';
import { useLocation } from 'utils/router';

import { useOptionalParticipationPanel } from '../ParticipationPanelContext';

import styles from './Audience.module.css';
import 'design-system/tokens.css';

export type AudienceTab = {
  name: string;
  label: ReactNode;
  url: string;
  content: ReactNode;
};

interface Props {
  tabs: AudienceTab[];
  activeTab: AudienceTab;
}

const Audience = ({ tabs, activeTab }: Props) => {
  const { formatMessage } = useIntl();
  const { searchStr } = useLocation();
  const panel = useOptionalParticipationPanel();
  // Same links, and same rule, as the platform Users page: both pages are
  // for admins only.
  const canManageUsers = usePermission({
    item: { type: 'route', path: '/admin/users' },
    action: 'access',
  });

  return (
    <div
      className={styles.audience}
      data-panel-collapsed={panel?.collapsed || undefined}
    >
      <Tabs
        selectedKey={activeTab.name}
        onSelectionChange={(key) => {
          const tab = tabs.find((item) => item.name === key);
          // Keeps the query, so a preview flag in the URL survives the switch.
          if (tab) clHistory.push({ pathname: tab.url, search: searchStr });
        }}
      >
        <TabList
          actions={
            canManageUsers && (
              <>
                <Button size={32} icon="shield-16" href="/admin/users/seats">
                  {formatMessage(usersMessages.seatsOverview)}
                </Button>
                <Button
                  size={32}
                  icon="file-chart-column-16"
                  href="/admin/dashboard/users"
                >
                  {formatMessage(usersMessages.userInsights)}
                </Button>
              </>
            )
          }
        >
          {tabs.map((tab) => (
            <Tab key={tab.name} id={tab.name}>
              {tab.label}
            </Tab>
          ))}
        </TabList>
        <TabPanel id={activeTab.name} className={styles.tabPanel}>
          {activeTab.content}
        </TabPanel>
      </Tabs>
    </div>
  );
};

export default Audience;
