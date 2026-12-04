import { defineMessages } from 'react-intl';

export default defineMessages({
  surveyQuestions: {
    id: 'app.containers.Admin.projects.project.surveyQuestions',
    defaultMessage: 'Survey questions',
  },
  deleteSurveyQuestions: {
    id: 'app.containers.Admin.projects.project.deleteSurveyQuestions',
    defaultMessage: 'Delete questions',
  },
  deleteQuestionsToReuse: {
    id: 'app.containers.Admin.projects.project.deleteQuestionsToReuse',
    defaultMessage: 'Delete the questions to use a previous survey',
  },
  surveyQuestionsDeleted: {
    id: 'app.containers.Admin.projects.project.surveyQuestionsDeleted',
    defaultMessage: 'Questions deleted',
  },
  undoDeleteQuestions: {
    id: 'app.containers.Admin.projects.project.undoDeleteQuestions',
    defaultMessage: 'Undo',
  },
  questionsUpdateFailed: {
    id: 'app.containers.Admin.projects.project.questionsUpdateFailed',
    defaultMessage: 'The questions could not be updated. Please try again.',
  },
  switchLockedResponses: {
    id: 'app.containers.Admin.projects.project.switchLockedResponses',
    defaultMessage:
      'This phase already has responses, so the kind of survey can no longer change.',
  },
  switchLockedPollQuestions: {
    id: 'app.containers.Admin.projects.project.switchLockedPollQuestions',
    defaultMessage:
      'This poll already has questions. Delete them first to use another kind of survey.',
  },
  switchSurveyMethodTitle: {
    id: 'app.containers.Admin.projects.project.switchSurveyMethodTitle',
    defaultMessage: 'Change the kind of survey?',
  },
  switchSurveyMethodIntro: {
    id: 'app.containers.Admin.projects.project.switchSurveyMethodIntro',
    defaultMessage:
      'The phase stays, but some of its setup does not carry over:',
  },
  switchLosesAccessSettings: {
    id: 'app.containers.Admin.projects.project.switchLosesAccessSettings',
    defaultMessage:
      'Access settings you changed for taking part in this phase are removed. The new kind of survey starts from the platform defaults.',
  },
  switchHidesSurveyForm: {
    id: 'app.containers.Admin.projects.project.switchHidesSurveyForm',
    defaultMessage:
      'The survey questions are hidden. They come back if you switch back to a survey.',
  },
  switchClearsEmbedUrl: {
    id: 'app.containers.Admin.projects.project.switchClearsEmbedUrl',
    defaultMessage: 'The external survey link is removed.',
  },
  switchChangesNotifications: {
    id: 'app.containers.Admin.projects.project.switchChangesNotifications',
    defaultMessage:
      'Notifications, insights and reports follow the new kind of survey.',
  },
  switchCancel: {
    id: 'app.containers.Admin.projects.project.switchCancel',
    defaultMessage: 'Cancel',
  },
  switchConfirm: {
    id: 'app.containers.Admin.projects.project.switchConfirm',
    defaultMessage: 'Change',
  },
  addQuestionsLead: {
    id: 'app.containers.Admin.projects.project.addQuestionsLead',
    defaultMessage:
      'Build the survey from scratch, or reuse one you ran before.',
  },
  editSurveyLead: {
    id: 'app.containers.Admin.projects.project.editSurveyLead',
    defaultMessage: 'Edit the questions, or delete them to start over.',
  },
  startFromScratch: {
    id: 'app.containers.Admin.projects.project.startFromScratch',
    defaultMessage: 'Start from scratch',
  },
  usePreviousSurvey: {
    id: 'app.containers.Admin.projects.project.usePreviousSurvey',
    defaultMessage: 'Use a previous survey',
  },
  usePreviousSurveyTooltip: {
    id: 'app.containers.Admin.projects.project.usePreviousSurveyTooltip',
    defaultMessage: 'Reuse the questions from a survey you ran before',
  },
  importResponses: {
    id: 'app.containers.Admin.projects.project.importResponses',
    defaultMessage: 'Import responses you already have',
  },
});
