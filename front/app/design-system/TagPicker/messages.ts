import { defineMessages } from 'react-intl';

export default defineMessages({
  search: {
    id: 'app.designSystem.TagPicker.search',
    defaultMessage: 'Search tags',
  },
  selectedCount: {
    id: 'app.designSystem.TagPicker.selectedCount',
    defaultMessage: '{count} selected',
  },
  searchGroups: {
    id: 'app.designSystem.TagPicker.searchGroups',
    defaultMessage: 'Search groups',
  },
  selectedGroupsCount: {
    id: 'app.designSystem.TagPicker.selectedGroupsCount',
    defaultMessage:
      '{count, plural, =0 {No groups selected} one {# group selected} other {# groups selected}}',
  },
  done: {
    id: 'app.designSystem.TagPicker.done',
    defaultMessage: 'Done',
  },
});
