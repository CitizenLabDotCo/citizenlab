import React, { ReactNode } from 'react';

import Button from 'design-system/Button';
import Tabs, { Tab, TabList, TabPanel } from 'design-system/Tabs';

import useAuthUser from 'api/me/useAuthUser';

import usersMessages from 'containers/Admin/users/messages';

import { useIntl } from 'utils/cl-intl';
import clHistory from 'utils/cl-router/history';
import { isAdmin } from 'utils/permissions/roles';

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
  const { data: authUser } = useAuthUser();
  const panel = useOptionalParticipationPanel();

  return (
    <div
      className={styles.audience}
      data-panel-collapsed={panel?.collapsed || undefined}
    >
      <Tabs
        selectedKey={activeTab.name}
        onSelectionChange={(key) => {
          const tab = tabs.find((item) => item.name === key);
          if (tab) clHistory.push(tab.url);
        }}
      >
        <div className={styles.header}>
          <TabList>
            {tabs.map((tab) => (
              <Tab key={tab.name} id={tab.name}>
                {tab.label}
              </Tab>
            ))}
          </TabList>
          {/* Same links, and same admins-only rule, as the platform Users page. */}
          {isAdmin(authUser) && (
            <div className={styles.actions}>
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
            </div>
          )}
        </div>
        <TabPanel id={activeTab.name} className={styles.tabPanel}>
          {activeTab.content}
        </TabPanel>
      </Tabs>
    </div>
  );
};

export default Audience;
