import { defineMessages } from 'react-intl';

export default defineMessages({
  pdfPageTitle: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.pdfPageTitle',
    defaultMessage: 'Export responses to PDF',
  },
  xlsxPageTitle: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.xlsxPageTitle',
    defaultMessage: 'Export responses to Excel',
  },
  coverSectionTitle: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.coverSectionTitle',
    defaultMessage: 'Cover settings',
  },
  includeCoverLabel: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.includeCoverLabel',
    defaultMessage: 'Include a cover page',
  },
  reportTitleLabel: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.reportTitleLabel',
    defaultMessage: 'Report title',
  },
  reportSubtitleLabel: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.reportSubtitleLabel',
    defaultMessage: 'Subtitle',
  },
  dateLabel: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.dateLabel',
    defaultMessage: 'Date',
  },
  preparedByLabel: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.preparedByLabel',
    defaultMessage: 'Prepared by',
  },
  notesLabel: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.notesLabel',
    defaultMessage: 'Additional notes (optional)',
  },
  fieldReviewSectionTitle: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.fieldReviewSectionTitle',
    defaultMessage: 'Review fields for PII',
  },
  fieldReviewWithFlags: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.fieldReviewWithFlags',
    defaultMessage:
      '{flaggedCount, plural, one {# field is} other {# fields are}} flagged as potential personal data and excluded by default. Toggle any field to include or exclude it.',
  },
  fieldReviewNoFlags: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.fieldReviewNoFlags',
    defaultMessage:
      'No fields were automatically flagged as personal data. Toggle any field to exclude it from the export.',
  },
  selectAllFields: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.selectAllFields',
    defaultMessage: 'Select all',
  },
  deselectAllFields: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.deselectAllFields',
    defaultMessage: 'Deselect all',
  },
  fieldsError: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.fieldsError',
    defaultMessage:
      'Could not load the fields for this export. Please close this window and try again.',
  },
  includeStatus: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.includeStatus',
    defaultMessage: 'Included',
  },
  excludeStatus: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.excludeStatus',
    defaultMessage: 'Excluded',
  },
  consentLabel: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.consentLabel',
    defaultMessage:
      'I confirm I have the authority to process and export this data, including any personal data included above.',
  },
  previewLabel: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.previewLabel',
    defaultMessage: 'Cover preview',
  },
  coverDisabledPreview: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.coverDisabledPreview',
    defaultMessage: 'The cover page is turned off.',
  },
  previewError: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.previewError',
    defaultMessage: 'Could not load the preview.',
  },
  zoomIn: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.zoomIn',
    defaultMessage: 'Zoom in',
  },
  zoomOut: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.zoomOut',
    defaultMessage: 'Zoom out',
  },
  cancelButton: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.cancelButton',
    defaultMessage: 'Cancel',
  },
  generateButton: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.generateButton',
    defaultMessage: 'Generate file',
  },
  exportError: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.exportError',
    defaultMessage:
      'Something went wrong generating the file. Please try again.',
  },
  exportProgress: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.exportProgress',
    defaultMessage: 'Generating the file… {percent, number, percent}',
  },
  renderingPdf: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.renderingPdf',
    defaultMessage:
      'Building the PDF… This can take several minutes for large surveys.',
  },
  exportStartedBy: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.exportStartedBy',
    defaultMessage: 'Export started by {name}.',
  },
  contentSectionTitle: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.contentSectionTitle',
    defaultMessage: 'Content',
  },
  hideUnansweredLabel: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.hideUnansweredLabel',
    defaultMessage: 'Hide unanswered questions',
  },
  hideUnansweredDescription: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.hideUnansweredDescription',
    defaultMessage:
      'Leave out the questions a respondent skipped, instead of showing "No answer". Makes the PDF shorter.',
  },
  estimatingSize: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.estimatingSize',
    defaultMessage: 'Estimating the size of the PDF…',
  },
  sizeEstimate: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.sizeEstimate',
    defaultMessage:
      '≈ {pages, plural, one {# page} other {# pages}} · {responses, plural, one {# response} other {# responses}}',
  },
  splitNotice: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.splitNotice2',
    defaultMessage:
      'This is too large for one PDF: you will get a ZIP file with several PDFs of about 500 pages each.',
  },
  largeExportWarning: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.largeExportWarning',
    defaultMessage:
      'This creates a document of about {pages, number} pages, with every answer of every respondent.',
  },
  lookingForResults: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.lookingForResults',
    defaultMessage: 'Looking for the overall results?',
  },
  needRawData: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.needRawData',
    defaultMessage: 'Need the raw data for analysis?',
  },
  openResultsSummary: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.openResultsSummary',
    defaultMessage: 'Download the results summary (PDF)',
  },
  openXlsxExport: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.openXlsxExport',
    defaultMessage: 'Export to Excel',
  },
  keepOpenOrComeBack: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.keepOpenOrComeBack',
    defaultMessage:
      'Your download starts automatically if you keep this window open. You can also close it and come back later: the file stays available here for 24 hours.',
  },
  exportReady: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.exportReady',
    defaultMessage: 'Your last export is ready (available until {expiresAt}).',
  },
  downloadExport: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.downloadExport',
    defaultMessage: 'Download',
  },
  downloadError: {
    id: 'app.containers.Admin.projects.project.inputResponseExport.downloadError',
    defaultMessage:
      'The file could not be downloaded. It may have expired: please generate it again.',
  },
});
