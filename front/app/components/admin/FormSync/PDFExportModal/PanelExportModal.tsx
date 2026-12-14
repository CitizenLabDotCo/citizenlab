import React, { useId } from 'react';

import { Controller, FormProvider } from 'react-hook-form';

import Banner from 'design-system/Banner';
import Checkbox from 'design-system/Checkbox';
import Modal from 'design-system/Modal';
import Text from 'design-system/Text';

import MultilocRichTextField from 'components/admin/MultilocFields/MultilocRichTextField';
import { FormType } from 'components/FormBuilder/utils';
import PanelFeedback from 'components/HookForm/Feedback/PanelFeedback';

import { MessageDescriptor, useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './PanelExportModal.module.css';
import 'design-system/tokens.css';

import type { ExportForm, FormPDFExportFormValues } from '.';

const CLICK_EXPORT_MESSAGES: { [key in FormType]: MessageDescriptor } = {
  input_form: messages.clickExportToPDFIdeaForm,
  survey: messages.clickExportToPDFSurvey,
};

const IT_IS_POSSIBLE_MESSAGES: { [key in FormType]: MessageDescriptor } = {
  input_form: messages.itIsAlsoPossibleIdeation,
  survey: messages.itIsAlsoPossibleSurvey,
};

interface Props {
  open: boolean;
  onClose: () => void;
  formType: FormType;
  methods: ExportForm;
  formHasLogic: boolean;
  loading: boolean;
  onExport: (formValues: FormPDFExportFormValues) => void;
}

// The new back office's version of the PDF export modal, in the design system.
const PanelExportModal = ({
  open,
  onClose,
  formType,
  methods,
  formHasLogic,
  loading,
  onExport,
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
      title={formatMessage(messages.exportAsPDF)}
      // Selecting text in an editor can end outside the modal.
      isDismissable={false}
      primaryAction={{
        label: formatMessage(messages.exportAsPDF),
        type: 'submit',
        form: formId,
        isPending: loading,
      }}
    >
      <FormProvider {...methods}>
        <form
          id={formId}
          className={styles.form}
          onSubmit={methods.handleSubmit(onExport)}
        >
          <PanelFeedback />
          <Banner tone="info">
            <ul className={styles.notes}>
              <li>{formatMessage(CLICK_EXPORT_MESSAGES[formType])}</li>
              <li>{formatMessage(IT_IS_POSSIBLE_MESSAGES[formType])}</li>
            </ul>
          </Banner>
          <Controller
            name="print_start_multiloc"
            control={methods.control}
            render={({ field }) => (
              <MultilocRichTextField
                id="pdf-export-start"
                label={formatMessage(
                  messages.collapsibleInstructionsStartTitle
                )}
                aria-label={formatMessage(messages.customiseStart)}
                placeholder={formatMessage(messages.customiseStart)}
                valueMultiloc={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                noVideos
                noLinks
              />
            )}
          />
          <Controller
            name="print_end_multiloc"
            control={methods.control}
            render={({ field }) => (
              <MultilocRichTextField
                id="pdf-export-end"
                label={formatMessage(messages.collapsibleInstructionsEndTitle)}
                aria-label={formatMessage(messages.customiseEnd)}
                placeholder={formatMessage(messages.customiseEnd)}
                valueMultiloc={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                noVideos
                noLinks
              />
            )}
          />
          {formHasLogic && (
            <Controller
              name="include_logic"
              control={methods.control}
              render={({ field }) => (
                <div className={styles.option}>
                  <Checkbox isSelected={field.value} onChange={field.onChange}>
                    {formatMessage(messages.includeLogic)}
                  </Checkbox>
                  <Text variant="small" tone="secondary">
                    {formatMessage(messages.includeLogicExplanation)}
                  </Text>
                </div>
              )}
            />
          )}
          <Controller
            name="print_personal_data_fields"
            control={methods.control}
            render={({ field }) => (
              <div className={styles.option}>
                <Checkbox isSelected={field.value} onChange={field.onChange}>
                  {formatMessage(messages.askPersonalData3)}
                </Checkbox>
                <Text variant="small" tone="secondary">
                  {formatMessage(messages.personalDataExplanation5)}
                </Text>
              </div>
            )}
          />
        </form>
      </FormProvider>
    </Modal>
  );
};

export default PanelExportModal;
