import { defineMessages } from 'react-intl';

export default defineMessages({
  responses: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.responses',
    defaultMessage: 'Responses',
  },
  responseCount: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.responseCount',
    defaultMessage: '{count, plural, one {# response} other {# responses}}',
  },
  searchResponses: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.searchResponses',
    defaultMessage: 'Search responses',
  },
  exportResponses: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.exportResponses',
    defaultMessage: 'Export responses',
  },
  manageEmpty: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.manageEmpty',
    defaultMessage:
      'Once the survey is live, you can review its responses here',
  },
  noMatchingResponses: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.noMatchingResponses',
    defaultMessage: 'No responses match your search',
  },

  respondentColumn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.respondentColumn',
    defaultMessage: 'Respondent',
  },
  submittedColumn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.submittedColumn',
    defaultMessage: 'Submitted',
  },
  orderBySubmitted: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.orderBySubmitted',
    defaultMessage: 'Order by submission date',
  },
  anonymous: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.anonymous',
    defaultMessage: 'Anonymous',
  },

  yes: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.yes',
    defaultMessage: 'Yes',
  },
  no: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.no',
    defaultMessage: 'No',
  },
  noAnswer: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.noAnswer',
    defaultMessage: 'No answer',
  },

  deleteResponsesExplanation: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.deleteResponsesExplanation',
    defaultMessage:
      '{count, plural, one {The response and all its answers will be deleted. You can undo this for a few seconds. After that, it cannot be recovered.} other {The # responses and all their answers will be deleted. You can undo this for a few seconds. After that, they cannot be recovered.}}',
  },
  undo: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.undo',
    defaultMessage: 'Undo',
  },

  editAnswers: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.editAnswers',
    defaultMessage: 'Edit answers',
  },
  saveAnswers: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.saveAnswers',
    defaultMessage: 'Save changes',
  },
  cancelEdit: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.cancelEdit',
    defaultMessage: 'Cancel',
  },
  noAnswerChanges: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.noAnswerChanges',
    defaultMessage: 'Change an answer first',
  },
  reasonForChange: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.reasonForChange',
    defaultMessage: 'Reason for change',
  },
  reasonForChangeDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.reasonForChangeDescription',
    defaultMessage:
      'Optional. Shown in the edit history. The respondent is not notified.',
  },
  otherAnswer: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.otherAnswer',
    defaultMessage: 'Other, please specify',
  },
  notEditable: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.notEditable',
    defaultMessage: "Can't be edited here",
  },
  saveAnswersError: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.saveAnswersError',
    defaultMessage: 'The answers could not be saved. Check them and try again.',
  },
  editHistory: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.editHistory',
    defaultMessage: 'Edit history',
  },
  editedBy: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.editedBy',
    defaultMessage:
      '{name} changed {count, plural, one {# answer} other {# answers}}',
  },
  deletedUser: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.deletedUser',
    defaultMessage: 'A deleted user',
  },
  changeReason: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.changeReason',
    defaultMessage: 'Reason: {reason}',
  },
  edited: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.edited',
    defaultMessage: 'Edited',
  },
  addResponse: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.addResponse',
    defaultMessage: 'Add a response',
  },
  addResponseDescription: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.addResponseDescription',
    defaultMessage:
      'Type in a response you received on paper, by phone or another way. It is saved without a respondent, and questions you leave empty stay unanswered.',
  },
  saveResponse: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.saveResponse',
    defaultMessage: 'Add response',
  },
  addResponseError: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.addResponseError',
    defaultMessage:
      'The response could not be added. Check the answers and try again.',
  },
  notTypeable: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.notTypeable',
    defaultMessage:
      "These questions can't be typed in here, so they stay unanswered. To include them, import the scanned form instead of typing it in.",
  },
  removeTag: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.removeTag',
    defaultMessage: 'Remove tag',
  },
  noProjectTags: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.noProjectTags',
    defaultMessage:
      'This project has no tags yet. Add them under Response tags in the Build view of this phase.',
  },
  questionColumn: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.questionColumn',
    defaultMessage: 'Q{number} · {title}',
  },
});
