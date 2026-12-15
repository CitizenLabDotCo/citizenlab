import React, { useId, useState } from 'react';

import { Controller, FormProvider, UseFormReturn } from 'react-hook-form';

import Checkbox from 'design-system/Checkbox';
import Modal from 'design-system/Modal';
import NumberField from 'design-system/NumberField';
import Text from 'design-system/Text';
import UnstyledButton from 'design-system/UnstyledButton';

import PDFExportModal from 'components/admin/FormSync/PDFExportModal';
import PanelFeedback from 'components/HookForm/Feedback/PanelFeedback';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from './messages';
import PanelFileField from './PanelFileField';
import styles from './PanelImportModal.module.css';
import PanelLocaleSelect from './PanelLocaleSelect';
import 'design-system/tokens.css';

import type { PdfImportValues } from './ImportPdfModal';

interface Props {
  phaseId: string;
  isSurvey: boolean;
  open: boolean;
  onClose: () => void;
  methods: UseFormReturn<PdfImportValues>;
  onSubmit: (values: PdfImportValues) => void;
  isPending: boolean;
}

// The new back office's version of the scanned forms import, in the design
// system. The form it needs opens in the PDF export modal, in place.
const PanelImportPdfModal = ({
  phaseId,
  isSurvey,
  open,
  onClose,
  methods,
  onSubmit,
  isPending,
}: Props) => {
  const { formatMessage } = useIntl();
  const formId = useId();
  const [exportOpened, setExportOpened] = useState(false);
  const file = methods.watch('file');
  const multipleForms = methods.watch('multiple_forms');

  return (
    <>
      <Modal
        isOpen={open && !exportOpened}
        onOpenChange={(isOpen) => {
          if (!isOpen) onClose();
        }}
        size={560}
        title={formatMessage(messages.importPDFFileTitle)}
        primaryAction={{
          label: formatMessage(messages.upload),
          type: 'submit',
          form: formId,
          isPending,
          isDisabled: !file?.base64,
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
                {...messages.uploadPdfFile}
                values={{
                  b: (chunks) => <strong>{chunks}</strong>,
                  hereLink: (
                    <UnstyledButton
                      className={styles.inlineLink}
                      onPress={() => setExportOpened(true)}
                    >
                      {formatMessage(messages.formCanBeDownloadedHere)}
                    </UnstyledButton>
                  ),
                }}
              />
            </Text>
            <PanelLocaleSelect />
            <PanelFileField acceptedFileTypes={['application/pdf']} />
            <Controller
              name="multiple_forms"
              control={methods.control}
              render={({ field }) => (
                <Checkbox
                  isSelected={field.value}
                  onChange={(isSelected) => {
                    field.onChange(isSelected);
                    if (!isSelected) {
                      methods.setValue('pages_per_form', undefined);
                    }
                  }}
                >
                  {formatMessage(messages.multipleFormsCheckbox)}
                </Checkbox>
              )}
            />
            {multipleForms && (
              <div className={styles.option}>
                <Controller
                  name="pages_per_form"
                  control={methods.control}
                  render={({ field, fieldState }) => (
                    <NumberField
                      label={formatMessage(messages.pagesPerFormLabel)}
                      value={field.value}
                      onChange={field.onChange}
                      minValue={1}
                      step={1}
                      description={formatMessage(
                        messages.pagesPerFormDescription
                      )}
                      errorMessage={fieldState.error?.message}
                      isInvalid={!!fieldState.error}
                      size={36}
                    />
                  )}
                />
              </div>
            )}
            <Controller
              name="personal_data"
              control={methods.control}
              render={({ field }) => (
                <Checkbox isSelected={field.value} onChange={field.onChange}>
                  {formatMessage(messages.formHasPersonalData)}
                </Checkbox>
              )}
            />
          </form>
        </FormProvider>
      </Modal>
      <PDFExportModal
        open={exportOpened}
        formType={isSurvey ? 'survey' : 'input_form'}
        onClose={() => setExportOpened(false)}
        phaseId={phaseId}
        variant="panel"
      />
    </>
  );
};

export default PanelImportPdfModal;
