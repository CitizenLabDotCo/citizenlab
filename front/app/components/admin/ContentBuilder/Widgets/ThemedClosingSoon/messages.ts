import { defineMessages } from 'react-intl';

export default defineMessages({
  closingSoonTitle: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.closingSoonTitle',
    defaultMessage: 'Closing soon',
  },
  label: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.label',
    defaultMessage: 'Label',
  },
  project: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.project',
    defaultMessage: 'Project',
  },
  projectHint: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.projectHint',
    defaultMessage:
      'Pick a project, or leave it empty to show the soonest closing one. Hidden when nothing is open.',
  },
  soonestClosing: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.soonestClosing',
    defaultMessage: 'The soonest closing open project',
  },
  text: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.text',
    defaultMessage: 'Text',
  },
  buttonLabel: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.buttonLabel',
    defaultMessage: 'Button text',
  },
  buttonLabelHint: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.buttonLabelHint',
    defaultMessage:
      'Leave empty to use the project’s own, such as “Take the survey”.',
  },
  fallbackButtonLabel: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.fallbackButtonLabel',
    defaultMessage: 'Take part',
  },
  hidden: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.hidden',
    defaultMessage: 'Closing soon is hidden',
  },
  noneOpen: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.noneOpen',
    defaultMessage:
      'No project is open right now, so residents do not see this block.',
  },
  pickedNotOpen: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.pickedNotOpen',
    defaultMessage:
      'The chosen project is not open, or residents cannot see it, so they do not see this block.',
  },
  // The copy a new widget is prefilled with.
  defaultLabel: {
    id: 'app.components.admin.ContentBuilder.Widgets.ThemedClosingSoon.defaultLabel',
    defaultMessage: 'Notice',
  },
});
