import React from 'react';

import { Box, Button, IconTooltip } from '@citizenlab/cl2-component-library';

import useFeatureFlag from 'hooks/useFeatureFlag';

import UpsellTooltip from 'components/UpsellTooltip';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import downloadExcelTemplate from './downloadExcelTemplate';
import messages from './messages';

interface Props {
  phaseId: string;
}

const ExcelDownloadButton = ({ phaseId }: Props) => {
  const { formatMessage } = useIntl();
  const inputImporterAllowed = useFeatureFlag({
    name: 'input_importer',
    onlyCheckAllowed: true,
  });

  return (
    <Box display="flex" alignItems="center">
      <UpsellTooltip disabled={inputImporterAllowed} theme="dark">
        <Button
          buttonStyle="text"
          icon="download"
          onClick={() => downloadExcelTemplate(phaseId)}
          disabled={!inputImporterAllowed}
          px="4px"
        >
          <FormattedMessage {...messages.template} />
        </Button>
      </UpsellTooltip>
      {inputImporterAllowed && (
        <IconTooltip
          content={formatMessage(messages.downloadExcelTemplateTooltip)}
        />
      )}
    </Box>
  );
};

export default ExcelDownloadButton;
