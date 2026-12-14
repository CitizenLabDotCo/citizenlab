import { defineMessages } from 'react-intl';

export default defineMessages({
  noEndDate: {
    id: 'app.containers.Admin.pagesAndMenu.containers.ContentBuilder.components.CraftComponents.OpenToParticipation.ProjectCarrousel.noEndDate',
    defaultMessage: 'No end date',
  },
  startingInXWeeks: {
    id: 'app.containers.Admin.pagesAndMenu.containers.ContentBuilder.components.Widgets._shared.ProjectCarrousel.startsInXWeeks',
    defaultMessage: 'Starting in {weeks} weeks',
  },
  startingInXDays: {
    id: 'app.containers.Admin.pagesAndMenu.containers.ContentBuilder.components.Widgets._shared.ProjectCarrousel.startsInXDays1',
    defaultMessage:
      '{days, plural, =0 {Starting in less than one day} one {Starting in # day} other {Starting in # days}}',
  },
  xWeeksAgo: {
    id: 'app.containers.Admin.pagesAndMenu.containers.ContentBuilder.components.Widgets._shared.ProjectCarrousel.xWeeksAgo',
    defaultMessage: '{weeks} weeks ago',
  },
  xDaysAgo: {
    id: 'app.containers.Admin.pagesAndMenu.containers.ContentBuilder.components.Widgets._shared.ProjectCarrousel.xDaysAgo',
    defaultMessage: '{days} days ago',
  },
});
