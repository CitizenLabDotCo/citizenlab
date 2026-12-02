import { defineMessages } from 'react-intl';

export default defineMessages({
  openInInsights: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ListInsights.openInInsights',
    defaultMessage: 'Open in Insights',
  },
  backToList: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ListInsights.backToList',
    defaultMessage: 'Back to the list',
  },
  showingListedResponses: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ListInsights.showingListedResponses',
    defaultMessage:
      'The question results show the {count, plural, one {# response} other {# responses}} from the list. Participation numbers, demographics and downloads still cover the whole phase.',
  },
  filtersNotApplied: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ListInsights.filtersNotApplied',
    defaultMessage:
      "Insights cover the whole phase. These list filters can't be applied here: {filters}.",
  },
  searchFilter: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.ListInsights.searchFilter',
    defaultMessage: 'Search: “{term}”',
  },
});
