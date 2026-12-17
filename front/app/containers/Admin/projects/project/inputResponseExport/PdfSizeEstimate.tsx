import React from 'react';

import { Box, Text } from '@citizenlab/cl2-component-library';

import { IInputResponsesPdfEstimate } from 'api/input_responses_pdf_estimate/types';

import Warning from 'components/UI/Warning';

import { FormattedMessage } from 'utils/cl-intl';

import messages from './messages';

// Above this size, admins looking for "the results" most likely picked the
// wrong export: point them to the summary and to Excel.
const LARGE_EXPORT_PAGES = 300;

type Props = {
  estimate?: IInputResponsesPdfEstimate;
  isLoading: boolean;
  // Not every page that offers the export has a results summary.
  onOpenResultsSummary?: () => void;
  onOpenXlsxExport: () => void;
};

// The expected size of the responses PDF, shown before the admin starts the
// export, with a pointer to the other exports when it gets very long.
const PdfSizeEstimate = ({
  estimate,
  isLoading,
  onOpenResultsSummary,
  onOpenXlsxExport,
}: Props) => {
  if (!estimate) {
    return isLoading ? (
      <Text m="0px" mb="8px" fontSize="s" color="textSecondary">
        <FormattedMessage {...messages.estimatingSize} />
      </Text>
    ) : null;
  }

  const { pages, responses, split } = estimate.data.attributes;

  return (
    <Box mb="12px">
      <Text m="0px" fontSize="s" color="textSecondary">
        <FormattedMessage
          {...messages.sizeEstimate}
          values={{ pages, responses }}
        />
      </Text>
      {split && (
        <Text m="0px" mt="4px" fontSize="s" color="textSecondary">
          <FormattedMessage {...messages.splitNotice} />
        </Text>
      )}
      {pages > LARGE_EXPORT_PAGES && (
        <Warning mt="8px">
          <>
            <FormattedMessage
              {...messages.largeExportWarning}
              values={{ pages }}
            />{' '}
            {onOpenResultsSummary && (
              <>
                <FormattedMessage {...messages.lookingForResults} />{' '}
                <button type="button" onClick={onOpenResultsSummary}>
                  <FormattedMessage {...messages.openResultsSummary} />
                </button>
                .{' '}
              </>
            )}
            <FormattedMessage {...messages.needRawData} />{' '}
            <button type="button" onClick={onOpenXlsxExport}>
              <FormattedMessage {...messages.openXlsxExport} />
            </button>
            .
          </>
        </Warning>
      )}
    </Box>
  );
};

export default PdfSizeEstimate;
