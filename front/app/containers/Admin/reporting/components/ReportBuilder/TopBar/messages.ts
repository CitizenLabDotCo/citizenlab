import { defineMessages } from 'react-intl';

export default defineMessages({
  reportBuilder: {
    id: 'app.modules.commercial.report_builder.admin.components.TopBar.reportBuilder',
    defaultMessage: 'Report builder',
  },
  quitReportConfirmationQuestion: {
    id: 'app.containers.AdminPage.ProjectEdit.survey.quitReportConfirmationQuestion',
    defaultMessage: 'Are you sure you want to leave?',
  },
  quitReportInfo: {
    id: 'app.containers.AdminPage.ProjectEdit.survey.quitReportInfo2',
    defaultMessage: "Your current changes won't be saved.",
  },
  confirmQuitButtonText: {
    id: 'app.containers.AdminPage.ProjectEdit.survey.confirmQuitButtonText1',
    defaultMessage: 'Yes, I want to leave',
  },
  cancelQuitButtonText: {
    id: 'app.containers.AdminPage.ProjectEdit.survey.cancelQuitButtonText',
    defaultMessage: 'Cancel',
  },
  cannotPrint: {
    id: 'app.containers.Admin.reporting.components.ReportBuilder.TopBar.cannotPrint',
    defaultMessage:
      'This report contains unsaved changes. Please save before printing.',
  },
  download: {
    id: 'app.containers.Admin.reporting.components.ReportBuilder.TopBar.download',
    defaultMessage: 'Download',
  },
  downloadAsPdf: {
    id: 'app.containers.Admin.reporting.components.ReportBuilder.TopBar.downloadAsPdf',
    defaultMessage: 'Download as PDF',
  },
  downloadAsWord: {
    id: 'app.containers.Admin.reporting.components.ReportBuilder.TopBar.downloadAsWord',
    defaultMessage: 'Download as Word',
  },
  titleTaken: {
    id: 'app.containers.Admin.reporting.components.ReportBuilder.TopBar.titleTaken',
    defaultMessage: 'Title is already taken',
  },
  refreshData: {
    id: 'app.containers.Admin.reporting.components.ReportBuilder.TopBar.refreshData',
    defaultMessage: 'Refresh data',
  },
  refreshDataTooltip: {
    id: 'app.containers.Admin.reporting.components.ReportBuilder.TopBar.refreshDataTooltip',
    defaultMessage:
      'The charts in this report show the numbers they were written with. Refreshing runs their queries again, so every chart in the report shows the numbers as they are today.',
  },
  refreshDataLastRefreshed: {
    id: 'app.containers.Admin.reporting.components.ReportBuilder.TopBar.refreshDataLastRefreshed',
    defaultMessage:
      'The charts show the numbers as they were on {dateTime}. Refreshing runs their queries again, for every chart in the report.',
  },
  refreshDataError: {
    id: 'app.containers.Admin.reporting.components.ReportBuilder.TopBar.refreshDataError',
    defaultMessage: 'The data could not be refreshed. Nothing was changed.',
  },
});
