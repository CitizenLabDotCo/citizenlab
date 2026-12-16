import { FormatMessage, ITab } from 'typings';

import messages from '../../messages';

export const getCommunityMonitorTabs = (
  formatMessage: FormatMessage
): ITab[] => {
  return [
    {
      label: formatMessage(messages.liveMonitor),
      url: `/admin/community-monitor/live-monitor`,
      name: 'live-monitor',
    },
    {
      label: formatMessage(messages.participants),
      name: 'participants',
      url: `/admin/community-monitor/participants`,
    },
    {
      label: formatMessage(messages.reports),
      url: '/admin/community-monitor/reports',
      name: 'reports',
    },
    // PROTOTYPE
    {
      label: 'Share',
      name: 'share',
      url: '/admin/community-monitor/share',
    },
    {
      label: formatMessage(messages.settings),
      name: 'settings',
      url: '/admin/community-monitor/settings',
    },
  ];
};
