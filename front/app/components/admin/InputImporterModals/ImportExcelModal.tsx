import React from 'react';

import { Box, Button, colors, Text } from '@citizenlab/cl2-component-library';
import { yupResolver } from '@hookform/resolvers/yup';
import { useForm, FormProvider } from 'react-hook-form';
import { SupportedLocale } from 'typings';
import { object, mixed } from 'yup';

import useAddOfflineIdeasAsync from 'api/import_ideas/useAddImportedIdeasAsync';
import usePhase from 'api/phases/usePhase';

import useLocale from 'hooks/useLocale';

import Feedback from 'components/HookForm/Feedback';
import SingleFileUploader from 'components/HookForm/SingleFileUploader';
import Modal from 'components/UI/Modal';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import Link from 'utils/cl-router/Link';
import { handleHookFormSubmissionError } from 'utils/errorUtils';
import validateLocale from 'utils/yup/validateLocale';

import { IDEA_IMPORT_FILE_MAX_SIZE_MB } from './constants';
import LocalePicker from './LocalePicker';
import messages from './messages';
import PanelImportExcelModal from './PanelImportExcelModal';

export interface ExcelImportValues {
  locale: SupportedLocale;
  file: Record<string, any>;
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

const ImportExcelModal = ({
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

  const downloadFormLink =
    phase?.data.attributes.participation_method === 'native_survey'
      ? ({
          to: '/admin/projects/$projectId/phases/$phaseId/survey-form',
          params: { projectId, phaseId },
        } as const)
      : ({
          to: '/admin/projects/$projectId/phases/$phaseId/form',
          params: { projectId, phaseId },
        } as const);

  const defaultValues = {
    locale,
    file: undefined,
  };

  const schema = object({
    locale: validateLocale().required(),
    file: mixed().required(formatMessage(messages.pleaseUploadFile)),
  });

  const methods = useForm<ExcelImportValues>({
    mode: 'onBlur',
    defaultValues,
    resolver: yupResolver(schema),
  });

  const submitFile = async ({ file, locale }: ExcelImportValues) => {
    if (!phaseId) return;

    try {
      await addOfflineIdeas({
        phase_id: phaseId,
        file: file.base64,
        format: 'xlsx',
        personal_data: false,
        locale,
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
      <PanelImportExcelModal
        phaseId={phaseId}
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
      close={onClose}
      header={<FormattedMessage {...messages.importExcelFileTitle} />}
    >
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(submitFile)}>
          <Box w="100%" p="24px">
            <Feedback onlyShowErrors />
            <Box mb="28px">
              <Text>
                <FormattedMessage
                  {...messages.uploadExcelFile}
                  values={{
                    b: (chunks) => (
                      <strong style={{ fontWeight: 'bold' }}>{chunks}</strong>
                    ),
                    hereLink: (
                      <Link {...downloadFormLink}>
                        <FormattedMessage
                          {...messages.templateCanBeDownloadedHere}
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
                accept=".xlsx"
                maxSizeMb={IDEA_IMPORT_FILE_MAX_SIZE_MB}
                shouldUnregister
              />
            </Box>

            <Box w="100%" display="flex" mt="32px">
              <Button
                bgColor={colors.primary}
                width="auto"
                type="submit"
                processing={isPending}
                disabled={isPending}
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

export default ImportExcelModal;
