import React, { useState } from 'react';

import { useRouter } from '@tanstack/react-router';

import Disclosure from 'design-system/Disclosure';
import IconButton from 'design-system/IconButton';
import Text from 'design-system/Text';
import UnstyledButton from 'design-system/UnstyledButton';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocale from 'hooks/useLocale';

import downloadExcelTemplate from 'components/admin/FormSync/downloadExcelTemplate';
import messages from 'components/admin/FormSync/messages';
import PDFExportModal from 'components/admin/FormSync/PDFExportModal';
import { FormType } from 'components/FormBuilder/utils';
import upsellMessages from 'components/UpsellTooltip/messages';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import managerMessages from '../messages';
import useInputTermLabels from '../useInputTermLabels';

import styles from './SideColumn.module.css';

interface Props {
  projectId: string;
  phaseId: string;
  formType: FormType;
  // Off when the method takes no scans, or the phase's paper form or
  // spreadsheet channel is off.
  showScans: boolean;
  showSpreadsheet: boolean;
}

// The library's Import paper form body: scans, then a spreadsheet.
const PaperFormImport = ({
  projectId,
  phaseId,
  formType,
  showScans,
  showSpreadsheet,
}: Props) => {
  const { formatMessage } = useIntl();
  const { inputTerm: phaseInputTerm } = useInputTermLabels();
  // A survey collects responses, whatever its phase's input term says.
  const inputTerm = formType === 'survey' ? 'response' : phaseInputTerm;
  const router = useRouter();
  const locale = useLocale();
  const [exportOpened, setExportOpened] = useState(false);
  const printedFormsEnabled = useFeatureFlag({ name: 'import_printed_forms' });
  const inputImporterAllowed = useFeatureFlag({
    name: 'input_importer',
    onlyCheckAllowed: true,
  });

  // Through the router, so the link keeps the back-office flag in its search.
  const importerPath = router.buildLocation({
    to: '/$locale/admin/projects/$projectId/phases/$phaseId/input-importer',
    params: { locale, projectId, phaseId },
    search: ({ project_backoffice_redesign }) => ({
      project_backoffice_redesign,
    }),
  }).href;
  const importerUpsell = inputImporterAllowed
    ? undefined
    : formatMessage(upsellMessages.tooltipContent);

  return (
    <div className={styles.paperImport}>
      {showScans && (
        <Text variant="ui" tone="secondary">
          <FormattedMessage
            {...managerMessages.noOfflineForm}
            values={{
              downloadLink: (
                <UnstyledButton
                  className={styles.inlineLink}
                  onPress={() => setExportOpened(true)}
                >
                  {formType === 'survey'
                    ? formatMessage(managerMessages.downloadFromSurvey)
                    : formatMessage(managerMessages.downloadFromForm, {
                        inputTerm,
                      })}
                </UnstyledButton>
              ),
            }}
          />
        </Text>
      )}
      {/* Figma Import paper form: one setting card per way in, each with an
          import button. */}
      <div className={styles.importCards}>
        {showScans && (
          <Disclosure
            header="static"
            title={formatMessage(managerMessages.paperForms)}
            description={formatMessage(managerMessages.paperFormsDescription, {
              inputTerm,
            })}
            actions={
              <IconButton
                icon="upload-16"
                aria-label={formatMessage(messages.importScans)}
                href={importerPath}
                disabledReason={
                  printedFormsEnabled
                    ? undefined
                    : `${formatMessage(
                        messages.unlockScanningTooltip1
                      )} ${formatMessage(messages.unlockScanningTooltip2)}`
                }
              />
            }
          />
        )}
        {showSpreadsheet && (
          <Disclosure
            header="static"
            title={formatMessage(messages.spreadsheet)}
            description={formatMessage(managerMessages.spreadsheetDescription, {
              inputTerm,
            })}
            actions={
              <>
                <IconButton
                  icon="download-16"
                  aria-label={formatMessage(
                    managerMessages.downloadExcelTemplate
                  )}
                  onPress={() => downloadExcelTemplate(phaseId)}
                  disabledReason={importerUpsell}
                />
                <IconButton
                  icon="upload-16"
                  aria-label={formatMessage(messages.importFile)}
                  href={importerPath}
                  disabledReason={importerUpsell}
                />
              </>
            }
          />
        )}
      </div>
      {showScans && (
        <PDFExportModal
          open={exportOpened}
          formType={formType}
          onClose={() => setExportOpened(false)}
          phaseId={phaseId}
          variant="panel"
        />
      )}
    </div>
  );
};

export default PaperFormImport;
