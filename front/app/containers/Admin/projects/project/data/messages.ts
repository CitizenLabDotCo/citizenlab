import { defineMessages } from 'react-intl';

export default defineMessages({
  dataTitle: {
    id: 'app.containers.AdminPage.Project.data.title',
    defaultMessage: 'Clear all participation data from this project',
  },
  dataDescription: {
    id: 'app.containers.AdminPage.Project.data.descriptionText1',
    defaultMessage:
      'Clear ideas, comments, votes, reactions, survey responses, poll responses, volunteers and event registrants. In the case of voting phases, this action will clear the votes but not the options.',
  },
  resetParticipationData: {
    id: 'app.containers.AdminPage.Project.resetParticipationData',
    defaultMessage: 'Reset all participation data',
  },
  confirmationTitle: {
    id: 'app.containers.AdminPage.Project.confirmation.title',
    defaultMessage: 'Are you sure you want to reset all participation data?',
  },
  confirmationDescription2: {
    id: 'app.containers.AdminPage.Project.confirmation.description2',
    defaultMessage:
      'This permanently deletes all inputs in this project, including those posted by admins and managers. It also deletes all comments, votes, reactions, survey and poll responses, volunteers and event registrants. This can’t be undone.',
  },
  confirmationYes: {
    id: 'app.containers.AdminPage.Project.confirmation.yes',
    defaultMessage: 'Reset all participation data',
  },
  confirmationNo: {
    id: 'app.containers.AdminPage.Project.confirmation.no',
    defaultMessage: 'Cancel',
  },
});
