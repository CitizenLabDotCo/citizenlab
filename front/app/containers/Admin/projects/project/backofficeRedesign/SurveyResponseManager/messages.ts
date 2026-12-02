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
});
