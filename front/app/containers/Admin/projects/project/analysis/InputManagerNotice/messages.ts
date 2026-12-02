import { defineMessages } from 'react-intl';

export default defineMessages({
  notice: {
    id: 'app.containers.AdminPage.projects.project.analysis.InputManagerNotice.notice',
    defaultMessage:
      'AI analysis now lives in the input manager: tags, Ask AI and AI tag suggestions are in {manageLink}. Summaries are in {insightsLink}.',
  },
  manage: {
    id: 'app.containers.AdminPage.projects.project.analysis.InputManagerNotice.manage',
    defaultMessage: 'Manage',
  },
  insights: {
    id: 'app.containers.AdminPage.projects.project.analysis.InputManagerNotice.insights',
    defaultMessage: 'Insights',
  },
});
