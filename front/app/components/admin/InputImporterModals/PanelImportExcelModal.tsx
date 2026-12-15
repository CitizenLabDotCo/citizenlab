import React, { useId } from 'react';

import { FormProvider, UseFormReturn } from 'react-hook-form';

import Modal from 'design-system/Modal';
import Text from 'design-system/Text';
import UnstyledButton from 'design-system/UnstyledButton';

import downloadExcelTemplate from 'components/admin/FormSync/downloadExcelTemplate';
import PanelFeedback from 'components/HookForm/Feedback/PanelFeedback';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from './messages';
import PanelFileField from './PanelFileField';
import styles from './PanelImportModal.module.css';
import PanelLocaleSelect from './PanelLocaleSelect';
import 'design-system/tokens.css';

import type { ExcelImportValues } from './ImportExcelModal';

const XLSX_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

interface Props {
  phaseId: string;
  open: boolean;
  onClose: () => void;
  methods: UseFormReturn<ExcelImportValues>;
  onSubmit: (values: ExcelImportValues) => void;
  isPending: boolean;
}

// The new back office's version of the spreadsheet import, in the design
// system. Its link downloads the template to fill in.
const PanelImportExcelModal = ({
  phaseId,
  open,
  onClose,
  methods,
  onSubmit,
  isPending,
}: Props) => {
  const { formatMessage } = useIntl();
  const formId = useId();

  return (
    <Modal
      isOpen={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      size={560}
      title={formatMessage(messages.importExcelFileTitle)}
      primaryAction={{
        label: formatMessage(messages.upload),
        type: 'submit',
        form: formId,
        isPending,
      }}
    >
      <FormProvider {...methods}>
        <form
          id={formId}
          className={styles.form}
          onSubmit={methods.handleSubmit(onSubmit)}
        >
          <PanelFeedback />
          <Text variant="ui" tone="secondary">
            <FormattedMessage
              {...messages.uploadExcelFile}
              values={{
                b: (chunks) => <strong>{chunks}</strong>,
                hereLink: (
                  <UnstyledButton
                    className={styles.inlineLink}
                    onPress={() => downloadExcelTemplate(phaseId)}
                  >
                    {formatMessage(messages.templateCanBeDownloadedHere)}
                  </UnstyledButton>
                ),
              }}
            />
          </Text>
          <PanelLocaleSelect />
          <PanelFileField acceptedFileTypes={[XLSX_TYPE]} />
        </form>
      </FormProvider>
    </Modal>
  );
};

export default PanelImportExcelModal;
