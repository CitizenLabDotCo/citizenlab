import React, { useState } from 'react';

import Button from 'design-system/Button';
import Divider from 'design-system/Divider';
import Text from 'design-system/Text';
import Tooltip from 'design-system/Tooltip';

import useFeatureFlag from 'hooks/useFeatureFlag';

import downloadExcelTemplate from 'components/admin/FormSync/downloadExcelTemplate';
import messages from 'components/admin/FormSync/messages';
import PDFExportModal from 'components/admin/FormSync/PDFExportModal';
import upsellMessages from 'components/UpsellTooltip/messages';

import { useIntl } from 'utils/cl-intl';

import styles from './BuildPanel.module.css';

interface Props {
  // Unset for a phase that isn't saved yet: there is no form to download.
  phaseId?: string;
  pdfImportSupported: boolean;
  onImportScans: () => void;
  onImportFile: () => void;
}

// The survey setup modal's way to bring in responses collected offline:
// scanned paper forms, then a spreadsheet.
const ImportResponsesSection = ({
  phaseId,
  pdfImportSupported,
  onImportScans,
  onImportFile,
}: Props) => {
  const { formatMessage } = useIntl();
  const [exportOpened, setExportOpened] = useState(false);
  const printedFormsEnabled = useFeatureFlag({ name: 'import_printed_forms' });
  const inputImporterAllowed = useFeatureFlag({
    name: 'input_importer',
    onlyCheckAllowed: true,
  });
  const upsellReason = inputImporterAllowed
    ? undefined
    : formatMessage(upsellMessages.tooltipContent);

  return (
    <div className={styles.importResponses}>
      {pdfImportSupported && (
        <>
          <div className={styles.importOption}>
            <div>
              <Text variant="ui" tone="primary">
                {formatMessage(messages.paperFormsOCR)}
              </Text>
              <Text variant="small" tone="secondary">
                {formatMessage(messages.paperFormsOCRDescription)}
              </Text>
            </div>
            <div className={styles.importActions}>
              {phaseId && (
                <Button
                  variant="quiet"
                  size={28}
                  icon="download-16"
                  onPress={() => setExportOpened(true)}
                >
                  {formatMessage(messages.downloadPDF)}
                </Button>
              )}
              <Button
                size={28}
                onPress={onImportScans}
                disabledReason={
                  printedFormsEnabled
                    ? undefined
                    : `${formatMessage(
                        messages.unlockScanningTooltip1
                      )} ${formatMessage(messages.unlockScanningTooltip2)}`
                }
              >
                {formatMessage(messages.importScans)}
              </Button>
            </div>
          </div>
          <Divider />
        </>
      )}
      <div className={styles.importOption}>
        <div>
          <Text variant="ui" tone="primary">
            {formatMessage(messages.spreadsheet)}
          </Text>
          <Text variant="small" tone="secondary">
            {formatMessage(messages.spreadsheetDescription)}
          </Text>
        </div>
        <div className={styles.importActions}>
          {phaseId &&
            (inputImporterAllowed ? (
              <Tooltip
                content={formatMessage(messages.downloadExcelTemplateTooltip)}
              >
                <Button
                  variant="quiet"
                  size={28}
                  icon="download-16"
                  onPress={() => downloadExcelTemplate(phaseId)}
                >
                  {formatMessage(messages.template)}
                </Button>
              </Tooltip>
            ) : (
              <Button
                variant="quiet"
                size={28}
                icon="download-16"
                disabledReason={upsellReason}
              >
                {formatMessage(messages.template)}
              </Button>
            ))}
          <Button
            size={28}
            onPress={onImportFile}
            disabledReason={upsellReason}
          >
            {formatMessage(messages.importFile)}
          </Button>
        </div>
      </div>
      {pdfImportSupported && phaseId && (
        <PDFExportModal
          open={exportOpened}
          formType="survey"
          onClose={() => setExportOpened(false)}
          phaseId={phaseId}
          variant="panel"
        />
      )}
    </div>
  );
};

export default ImportResponsesSection;
