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

  deleted: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.deleted',
    defaultMessage: 'Deleted',
  },
  deletedResponses: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.deletedResponses',
    defaultMessage: 'Deleted responses',
  },
  deletedResponseCount: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.deletedResponseCount',
    defaultMessage:
      '{count, plural, one {# deleted response} other {# deleted responses}}',
  },
  noDeletedResponses: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.noDeletedResponses',
    defaultMessage: 'No deleted responses',
  },
  moveToDeleted: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.moveToDeleted',
    defaultMessage:
      '{count, plural, one {Delete the response. It stays in Deleted for 30 days and can be restored} other {Delete # responses. They stay in Deleted for 30 days and can be restored}}',
  },
  movingToDeleted: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.movingToDeleted',
    defaultMessage:
      '{count, plural, one {Deleting # response…} other {Deleting # responses…}}',
  },
  movedToDeleted: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.movedToDeleted',
    defaultMessage:
      '{count, plural, one {# response moved to Deleted. You can restore it for 30 days} other {# responses moved to Deleted. You can restore them for 30 days}}',
  },
  restore: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.restore',
    defaultMessage: 'Restore',
  },
  restored: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.restored',
    defaultMessage:
      '{count, plural, one {# response restored} other {# responses restored}}',
  },
  restoreFailed: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.restoreFailed',
    defaultMessage:
      '{count, plural, one {Could not restore the response. Please try again.} other {Could not restore the # responses. Please try again.}}',
  },
  deletePermanently: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.deletePermanently',
    defaultMessage: 'Delete permanently',
  },
  deletePermanentlyTitle: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.deletePermanentlyTitle',
    defaultMessage:
      '{count, plural, one {Delete this response permanently?} other {Delete # responses permanently?}}',
  },
  deletePermanentlyExplanation: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.deletePermanentlyExplanation',
    defaultMessage:
      '{count, plural, one {The response and all its answers will be deleted. It cannot be restored.} other {The # responses and all their answers will be deleted. They cannot be restored.}}',
  },
  deletedPermanently: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.deletedPermanently',
    defaultMessage:
      '{count, plural, one {# response deleted permanently} other {# responses deleted permanently}}',
  },
  restorableUntil: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.restorableUntil',
    defaultMessage: 'Deleted. You can restore it until {date}.',
  },
  daysLeft: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.daysLeft',
    defaultMessage:
      '{days, plural, =0 {Less than a day left} one {# day left} other {# days left}}',
  },

  editAnswers: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.editAnswers',
    defaultMessage: 'Edit answers',
  },
  onlineAnswersNotEditable: {
    id: 'app.containers.Admin.projects.project.backofficeRedesign.SurveyResponseManager.onlineAnswersNotEditable',
    defaultMessage:
      "Online responses can't be edited. Only responses from other channels (paper, phone…) can be corrected.",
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
});
