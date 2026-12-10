import React, { useState } from 'react';

import { Box, Button, Text } from '@citizenlab/cl2-component-library';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from './messages';

type Props = {
  expiresAt: Date;
  onDownload: () => Promise<void>;
};

// A finished export of this admin that is still stored on the server, so it
// can be downloaded after closing and reopening the modal.
const PdfExportReady = ({ expiresAt, onDownload }: Props) => {
  const { formatDate } = useIntl();
  const [isDownloading, setIsDownloading] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleDownload = async () => {
    setIsDownloading(true);
    setFailed(false);
    try {
      await onDownload();
    } catch {
      setFailed(true);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Box mb="12px">
      <Box display="flex" alignItems="center" gap="12px">
        <Text m="0px" fontSize="s">
          <FormattedMessage
            {...messages.exportReady}
            values={{
              expiresAt: formatDate(expiresAt, {
                day: 'numeric',
                month: 'long',
                hour: '2-digit',
                minute: '2-digit',
              }),
            }}
          />
        </Text>
        <Button
          buttonStyle="secondary-outlined"
          icon="download"
          width="auto"
          onClick={handleDownload}
          processing={isDownloading}
        >
          <FormattedMessage {...messages.downloadExport} />
        </Button>
      </Box>
      {failed && (
        <Text color="red600" m="0px" mt="8px" fontSize="s">
          <FormattedMessage {...messages.downloadError} />
        </Text>
      )}
    </Box>
  );
};

export default PdfExportReady;
