import { defineMessages } from 'react-intl';

export default defineMessages({
  previewProject: {
    id: 'app.containers.Admin.projects.project.previewProject',
    defaultMessage: 'Preview the project page',
  },
  failed: {
    id: 'app.containers.Admin.projects.setupReview.failed',
    defaultMessage: 'Review could not be saved. Select the card to try again.',
  },

  archived: {
    id: 'app.containers.Admin.projects.all.components.archived',
    defaultMessage: 'Archived',
  },
  draft: {
    id: 'app.containers.Admin.projects.all.components.draft',
    defaultMessage: 'Draft',
  },
  deleteProjectModalTitle: {
    id: 'app.containers.Admin.projects.all.deleteProjectModalTitle',
    defaultMessage: 'Delete this project permanently?',
  },
  deleteProjectModalWarning: {
    id: 'app.containers.Admin.projects.all.deleteProjectModalWarning1',
    defaultMessage:
      'This will permanently delete this project and all of its associated data, such as ideas, comments, votes, and survey responses.',
  },
  deleteProjectError: {
    id: 'app.containers.Admin.projects.all.deleteProjectError',
    defaultMessage:
      'There was an error deleting this project, please try again later.',
  },
  copyProjectError: {
    id: 'app.containers.Admin.projects.all.copyProjectError',
    defaultMessage:
      'There was an error copying this project, please try again later.',
  },
  copyProjectInProgressError: {
    id: 'app.containers.Admin.projects.all.copyProjectInProgressError',
    defaultMessage:
      'Another copy with the same title is still being made. Please try again in a moment.',
  },
  deleteProjectButtonFull: {
    id: 'app.containers.Admin.projects.all.deleteProjectButtonFull',
    defaultMessage: 'Delete project',
  },
  copyProjectButton: {
    id: 'app.containers.Admin.projects.all.copyProjectButton',
    defaultMessage: 'Copy project',
  },
  copyingProject: {
    id: 'app.containers.Admin.projects.all.copyingProject',
    defaultMessage: 'Copying project…',
  },
  xGroupsHaveAccess: {
    id: 'app.containers.AdminPage.ProjectEdit.xGroupsHaveAccess',
    defaultMessage:
      '{groupCount, plural, no {# groups can view} one {# group can view} other {# groups can view}}',
  },
  onlyAdminsCanView: {
    id: 'app.containers.AdminPage.ProjectEdit.onlyAdminsCanView',
    defaultMessage: 'Only admins can view',
  },
  editButtonLabel: {
    id: 'app.containers.AdminPage.ProjectEdit.editButtonLabel',
    defaultMessage: 'Edit',
  },
  saveChanges: {
    id: 'app.containers.AdminPage.ProjectEdit.saveAccessChanges',
    defaultMessage: 'Save changes',
  },
  saveFailed: {
    id: 'app.containers.AdminPage.ProjectEdit.accessSaveFailed',
    defaultMessage: 'The changes could not be saved. Please try again.',
  },
});
