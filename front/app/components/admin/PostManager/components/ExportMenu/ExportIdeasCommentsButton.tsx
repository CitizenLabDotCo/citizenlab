import React, { useState } from 'react';

import { fontSizes } from '@citizenlab/cl2-component-library';
import { saveAs } from 'file-saver';
import { isString } from 'lodash-es';

import { API_PATH } from 'containers/App/constants';

import ButtonWithLink from 'components/UI/ButtonWithLink';

import { trackEventByName } from 'utils/analytics';
import { FormattedMessage, useIntl } from 'utils/cl-intl';
import { requestBlob } from 'utils/requestBlob';

import messages from '../../messages';
import tracks from '../../tracks';
import { exportType } from '../ExportMenu';

interface Props {
  exportQueryParameter: 'all' | string | string[];
  exportType: exportType;
  // Set when exporting from inside a project.
  projectId?: string;
}

const ExportCommentsButton = ({
  exportQueryParameter: queryParameter,
  exportType,
  projectId,
}: Props) => {
  const [exporting, setExporting] = useState(false);
  const { formatDate, formatMessage } = useIntl();

  const handleExportComments = async () => {
    const queryParametersObject = {};
    if (isString(queryParameter) && queryParameter !== 'all') {
      queryParametersObject['project'] = queryParameter;
    } else if (!isString(queryParameter)) {
      queryParametersObject['ideas'] = queryParameter;
      if (projectId) queryParametersObject['project'] = projectId;
    }

    try {
      setExporting(true);
      const blob = await requestBlob(
        `${API_PATH}/ideas/comments/as_xlsx`,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        queryParametersObject
      );
      saveAs(
        blob,
        `${formatMessage(messages.inputCommentsExportFileName)}_${formatDate(
          Date.now()
        )}.xlsx`
      );
      setExporting(false);
    } catch (error) {
      setExporting(false);
    }

    // track this click for user analytics
    trackEventByName(tracks.clickExportComments);
  };

  return (
    <ButtonWithLink
      buttonStyle="text"
      onClick={handleExportComments}
      processing={exporting}
      padding="0"
      fontSize={`${fontSizes.s}px`}
    >
      {exportType === 'all' && (
        <FormattedMessage {...messages.exportIdeasComments2} />
      )}
      {exportType === 'project' && (
        <FormattedMessage {...messages.exportIdeasCommentsProjects2} />
      )}
      {exportType === 'selected_posts' && (
        <FormattedMessage {...messages.exportSelectedInputsComments2} />
      )}
    </ButtonWithLink>
  );
};

export default ExportCommentsButton;
