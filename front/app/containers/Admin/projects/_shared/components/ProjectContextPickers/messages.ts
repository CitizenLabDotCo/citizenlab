import { defineMessages } from 'react-intl';

export default defineMessages({
  contextNoSpace: {
    id: 'app.containers.Admin.projects.project.contextNoSpace',
    defaultMessage: 'No space',
  },
  contextNoFolder: {
    id: 'app.containers.Admin.projects.project.contextNoFolder',
    defaultMessage: 'No folder',
  },
  contextLoadFailed: {
    id: 'app.containers.Admin.projects.project.contextLoadFailed',
    defaultMessage:
      'The spaces and folders could not be loaded. You can still create the project and move it later.',
  },
  contextRetry: {
    id: 'app.containers.Admin.projects.project.contextRetry',
    defaultMessage: 'Try again',
  },
});
