import React, { useEffect } from 'react';

import { Box, Text, Button, colors } from '@citizenlab/cl2-component-library';
import { yupResolver } from '@hookform/resolvers/yup';
import { useForm, FormProvider, Resolver } from 'react-hook-form';
import { SupportedLocale } from 'typings';
import { object, mixed, boolean, number } from 'yup';

import useAddOfflineIdeasAsync from 'api/import_ideas/useAddImportedIdeasAsync';
import usePhase from 'api/phases/usePhase';

import useLocale from 'hooks/useLocale';

import CheckboxWithLabel from 'components/HookForm/CheckboxWithLabel';
import Feedback from 'components/HookForm/Feedback';
import Input from 'components/HookForm/Input';
import SingleFileUploader from 'components/HookForm/SingleFileUploader';
import Modal from 'components/UI/Modal';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import Link from 'utils/cl-router/Link';
import { handleHookFormSubmissionError } from 'utils/errorUtils';
import validateLocale from 'utils/yup/validateLocale';

import { IDEA_IMPORT_FILE_MAX_SIZE_MB } from './constants';
import LocalePicker from './LocalePicker';
import messages from './messages';
import PanelImportPdfModal from './PanelImportPdfModal';

export interface PdfImportValues {
  locale: SupportedLocale;
  file?: Record<string, any>;
  personal_data: boolean;
  multiple_forms: boolean;
  pages_per_form: number | undefined;
}

interface Props {
  projectId: string;
  phaseId: string;
  open: boolean;
  onClose: () => void;
  /** Called once the file is uploaded, after the modal closes. */
  onUploaded?: () => void;
  // Panel: the new back office's design-system modal.
  variant?: 'panel';
}

const ImportPdfModal = ({
  projectId,
  phaseId,
  open,
  onClose,
  onUploaded,
  variant,
}: Props) => {
  const { formatMessage } = useIntl();
  const { mutateAsync: addOfflineIdeas, isPending } = useAddOfflineIdeasAsync();
  const locale = useLocale();
  const { data: phase } = usePhase(phaseId);

  const downloadFormParams = { projectId, phaseId };
  const downloadFormLink =
    phase?.data.attributes.participation_method === 'native_survey'
      ? ({
          to: '/admin/projects/$projectId/phases/$phaseId/survey-form',
          params: downloadFormParams,
        } as const)
      : ({
          to: '/admin/projects/$projectId/phases/$phaseId/form',
          params: downloadFormParams,
        } as const);

  const defaultValues = {
    locale,
    file: undefined,
    personal_data: false,
    multiple_forms: false,
    pages_per_form: undefined,
  };

  const schema = object({
    locale: validateLocale().required(),
    file: mixed().required(formatMessage(messages.pleaseUploadFile)),
    personal_data: boolean().required(),
    multiple_forms: boolean().required(),
    pages_per_form: number()
      .transform((value, originalValue) =>
        originalValue === '' || originalValue === undefined ? undefined : value
      )
      .when('multiple_forms', {
        is: true,
        then: (s) => s.required(formatMessage(messages.pagesPerFormRequired)),
      }),
  });

  const methods = useForm<PdfImportValues>({
    mode: 'onBlur',
    defaultValues,
    resolver: yupResolver(schema) as Resolver<PdfImportValues>,
  });

  const file = methods.watch('file');
  const multipleFormsChecked = methods.watch('multiple_forms');

  useEffect(() => {
    // If we uncheck the "multiple forms" checkbox,
    // we want to reset the pages_per_form field
    if (!multipleFormsChecked) {
      methods.setValue('pages_per_form', undefined);
    }
  }, [multipleFormsChecked, methods]);

  const submitFile = async ({
    file,
    locale,
    personal_data,
    multiple_forms,
    pages_per_form,
  }: PdfImportValues) => {
    if (!phaseId) return;

    try {
      await addOfflineIdeas({
        phase_id: phaseId,
        file: file?.base64,
        format: 'pdf',
        locale,
        personal_data,
        pages_per_form: multiple_forms ? pages_per_form : undefined,
      });

      onClose();
      methods.reset();
      onUploaded?.();
    } catch (e) {
      handleHookFormSubmissionError(e, methods.setError);
    }
  };
  if (variant === 'panel') {
    return (
      <PanelImportPdfModal
        phaseId={phaseId}
        isSurvey={
          phase?.data.attributes.participation_method === 'native_survey'
        }
        open={open}
        onClose={() => {
          methods.reset();
          onClose();
        }}
        methods={methods}
        onSubmit={submitFile}
        isPending={isPending}
      />
    );
  }

  return (
    <Modal
      width="780px"
      opened={open}
      close={() => {
        methods.reset();
        onClose();
      }}
      header={<FormattedMessage {...messages.importPDFFileTitle} />}
    >
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(submitFile)}>
          <Box w="100%" p="24px">
            <Feedback onlyShowErrors />
            <Box mb="28px">
              <Text>
                <FormattedMessage
                  {...messages.uploadPdfFile}
                  values={{
                    b: (chunks) => (
                      <strong style={{ fontWeight: 'bold' }}>{chunks}</strong>
                    ),
                    hereLink: (
                      <Link {...downloadFormLink}>
                        <FormattedMessage
                          {...messages.formCanBeDownloadedHere}
                        />
                      </Link>
                    ),
                  }}
                />
              </Text>
            </Box>

            <LocalePicker />

            <Box>
              <SingleFileUploader
                name="file"
                accept=".pdf"
                maxSizeMb={IDEA_IMPORT_FILE_MAX_SIZE_MB}
                shouldUnregister
              />
            </Box>

            <Box mt="24px">
              <CheckboxWithLabel
                name="multiple_forms"
                label={<FormattedMessage {...messages.multipleFormsCheckbox} />}
              />
            </Box>
            {multipleFormsChecked && (
              <Box mt="16px">
                <Input
                  name="pages_per_form"
                  type="number"
                  label={formatMessage(messages.pagesPerFormLabel)}
                  min="1"
                  step="1"
                />

                <Text fontSize="s" color="textSecondary" mt="4px">
                  <FormattedMessage {...messages.pagesPerFormDescription} />
                </Text>
              </Box>
            )}

            <Box mt="24px">
              <CheckboxWithLabel
                name="personal_data"
                label={<FormattedMessage {...messages.formHasPersonalData} />}
              />
            </Box>
            <Box w="100%" display="flex" mt="32px">
              <Button
                bgColor={colors.primary}
                width="auto"
                type="submit"
                processing={isPending}
                disabled={!file?.base64}
              >
                <FormattedMessage {...messages.upload} />
              </Button>
            </Box>
          </Box>
        </form>
      </FormProvider>
    </Modal>
  );
};

export default ImportPdfModal;
