import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { FormBuilderConfig } from 'components/FormBuilder/utils';
import Warning from 'components/UI/Warning';

import { FormattedMessage } from 'utils/cl-intl';

import AccessRightsNotice from './AccessRightsNotice';
import messages from './messages';
import SurveyDemographics from './SurveyDemographics';

export const nativeSurveyConfig: FormBuilderConfig = {
  type: 'survey',
  formBuilderTitle: messages.survey,
  viewFormLinkCopy: messages.viewSurvey,
  toolboxTitle: messages.addSurveyContent,
  formSavedSuccessMessage: messages.successMessage,
  supportArticleLink: messages.supportArticleLinkSurvey,
  formEndPageLogicOption: messages.surveyEnd,
  pagesLogicHelperText: messages.pagesLogicHelperText,

  toolboxFieldsToInclude: [
    // When adding new fields, confirm that the BE list matches
    'text',
    'multiline_text',
    'multiselect',
    'number',
    'select',
    'linear_scale',
    'ranking',
    'rating',
    'matrix_linear_scale',
    'sentiment_linear_scale',
    'page',
    'file_upload',
    'shapefile_upload',
    'title_multiloc',
    'html_multiloc',
    'files',
    'image_files',
    'topic_ids',
    'multiselect_image',
    'point',
    'line',
    'polygon',
    'multipoint',
  ],
  displayBuiltInFields: false,
  builtInFields: [],
  showStatusBadge: true,
  getWarningNotice: () => {
    return (
      <Box id="e2e-warning-notice" mb="16px">
        <Warning>
          <FormattedMessage {...messages.existingSubmissionsWarning} />
        </Warning>
      </Box>
    );
  },
  getAccessRightsNotice: (projectId, phaseId, handleClose) => {
    return projectId && phaseId ? (
      <AccessRightsNotice
        projectId={projectId}
        phaseId={phaseId}
        handleClose={handleClose}
      />
    ) : null;
  },
  getUserFieldsNotice: () => {
    return <SurveyDemographics />;
  },
};
