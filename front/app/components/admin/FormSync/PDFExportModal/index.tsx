import React, { useEffect, useState } from 'react';

import {
  Box,
  CollapsibleContainer,
  Text,
} from '@citizenlab/cl2-component-library';
import { yupResolver } from '@hookform/resolvers/yup';
import { useForm, FormProvider } from 'react-hook-form';
import { useTheme } from 'styled-components';
import { Multiloc } from 'typings';
import { object, boolean } from 'yup';

import useCustomFields from 'api/custom_fields/useCustomFields';
import useCustomForm from 'api/custom_form/useCustomForm';
import useUpdateCustomForm from 'api/custom_form/useUpdateCustomForm';
import { IPhaseData } from 'api/phases/types';
import usePhase from 'api/phases/usePhase';

import useLocale from 'hooks/useLocale';
import useLocalize from 'hooks/useLocalize';

import { saveIdeaFormAsPDF } from 'containers/Admin/projects/project/inputForm/saveIdeaFormAsPDF';
import { supportsNativeSurvey } from 'containers/Admin/projects/project/inputImporter/ReviewSection/utils';
import { saveSurveyAsPDF } from 'containers/Admin/projects/project/surveyFormAssets/saveSurveyAsPDF';
import { appLocalePairs } from 'containers/App/constants';

import { FormType } from 'components/FormBuilder/utils';
import Feedback from 'components/HookForm/Feedback';
import Modal from 'components/UI/Modal';

import { FormattedMessage, useIntl, MessageDescriptor } from 'utils/cl-intl';
import { handleHookFormSubmissionError } from 'utils/errorUtils';

import FormActions from './FormActions';
import LogicCheckbox from './LogicCheckbox';
import messages from './messages';
import MultilocFieldCollapsible from './MultilocFieldCollapsible';
import PanelExportModal from './PanelExportModal';
import PersonalDataCheckbox from './PersonalDataCheckbox';
import questionsMissingTitles from './questionsMissingTitles';

export interface FormPDFExportFormValues {
  print_start_multiloc?: Multiloc;
  print_end_multiloc?: Multiloc;
  print_personal_data_fields: boolean;
  include_logic: boolean;
}

const CLICK_EXPORT_MESSAGES: { [key in FormType]: MessageDescriptor } = {
  input_form: messages.clickExportToPDFIdeaForm,
  survey: messages.clickExportToPDFSurvey,
};

const IT_IS_POSSIBLE_MESSAGES: { [key in FormType]: MessageDescriptor } = {
  input_form: messages.itIsAlsoPossibleIdeation,
  survey: messages.itIsAlsoPossibleSurvey,
};

const schema = object({
  print_start_multiloc: object(),
  print_end_multiloc: object(),
  print_personal_data_fields: boolean().required(),
  include_logic: boolean().required(),
});

const useExportForm = () =>
  useForm({
    mode: 'onSubmit',
    defaultValues: {
      print_start_multiloc: {},
      print_end_multiloc: {},
      print_personal_data_fields: false,
      include_logic: false,
    },
    resolver: yupResolver(schema),
  });

// The form both versions of the modal fill in.
export type ExportForm = ReturnType<typeof useExportForm>;

type PDFExportModalProps = Props & {
  phase: IPhaseData;
};

const PDFExportModal = ({
  open,
  formType,
  onClose,
  phase,
  variant,
}: PDFExportModalProps) => {
  const { formatMessage, formatList } = useIntl();
  const [loading, setLoading] = useState(false);
  const theme = useTheme();
  const locale = useLocale();
  const localize = useLocalize();
  const { data: customForm } = useCustomForm(phase);
  const { mutateAsync: updateCustomForm } = useUpdateCustomForm(phase);
  const { data: customFields } = useCustomFields({ phaseId: phase.id });
  const phaseId = phase.id;

  const formHasLogic = customFields?.some(
    (field) => (field.logic.jumps?.length ?? 0) > 0 || !!field.logic.next
  );

  const methods = useExportForm();

  useEffect(() => {
    if (customForm) {
      methods.reset({
        print_start_multiloc: customForm.data.attributes.print_start_multiloc,
        print_end_multiloc: customForm.data.attributes.print_end_multiloc,
        print_personal_data_fields:
          customForm.data.attributes.print_personal_data_fields,
        include_logic: !!formHasLogic,
      });
    }
  }, [customForm, methods, formHasLogic]);

  const onExport = async ({
    print_personal_data_fields: personal_data,
    include_logic,
  }: FormPDFExportFormValues) => {
    if (supportsNativeSurvey(phase.attributes.participation_method)) {
      await saveSurveyAsPDF({
        phaseId,
        locale,
        personal_data,
        include_logic,
      });
    } else {
      await saveIdeaFormAsPDF({
        phaseId,
        locale,
        personal_data,
        include_logic,
      });
    }
  };

  const handleExport = async (formValues: FormPDFExportFormValues) => {
    const untitledQuestions = questionsMissingTitles(
      customFields ?? [],
      locale
    );
    if (untitledQuestions.length > 0) {
      methods.setError('root.questionsMissingTitles', {
        message: formatMessage(messages.questionsMissingTitles, {
          language: appLocalePairs[locale],
          count: untitledQuestions.length,
          questions: formatList(
            untitledQuestions.map(({ title_multiloc }) =>
              localize(title_multiloc, {
                // localize keeps a title stored as '', so name the question by
                // its first title that has text.
                fallback: Object.values(title_multiloc).find((title) =>
                  title.trim()
                ),
              })
            )
          ),
        }),
      });
      return;
    }

    setLoading(true);

    try {
      await updateCustomForm({
        printStartMultiloc: formValues.print_start_multiloc,
        printEndMultiloc: formValues.print_end_multiloc,
        printPersonalDataFields: formValues.print_personal_data_fields,
      });
      await onExport(formValues);
      setLoading(false);
      onClose();
    } catch (e) {
      setLoading(false);

      handleHookFormSubmissionError(e, methods.setError);
    }
  };

  if (variant === 'panel') {
    return (
      <PanelExportModal
        open={open}
        onClose={onClose}
        formType={formType}
        methods={methods}
        formHasLogic={!!formHasLogic}
        loading={loading}
        onExport={handleExport}
      />
    );
  }

  return (
    <Modal
      width="580px"
      opened={open}
      close={onClose}
      header={<FormattedMessage {...messages.exportAsPDF} />}
      // This is necessary to prevent the modal from closing when you e.g. select text in
      // the textarea and happen to arrive outside of the modal with your cursor.
      closeOnClickOutside={false}
    >
      <Box p="24px">
        <CollapsibleContainer
          mb="24px"
          title={formatMessage(messages.notes)}
          titleVariant="h4"
          titleAs="h2"
          titleFontWeight="bold"
          titlePadding="16px"
          border={`1px solid ${theme.colors.grey300}`}
          borderRadius={theme.borderRadius}
          isOpenByDefault
        >
          <Box
            as="ul"
            // pt is less than pb because we have some "illusion" of padding coming from the title component
            pt="12px"
            pb="24px"
            px="36px"
            m="0"
          >
            <Text as="li">
              <FormattedMessage {...CLICK_EXPORT_MESSAGES[formType]} />
            </Text>
            <Text as="li" mb="0">
              <FormattedMessage {...IT_IS_POSSIBLE_MESSAGES[formType]} />
            </Text>
          </Box>
        </CollapsibleContainer>
        <FormProvider {...methods}>
          <form onSubmit={methods.handleSubmit(handleExport)}>
            <Feedback onlyShowErrors />
            <Box mb="24px">
              <MultilocFieldCollapsible
                title={formatMessage(
                  messages.collapsibleInstructionsStartTitle
                )}
                name="print_start_multiloc"
                label={formatMessage(messages.customiseStart)}
              />
              <MultilocFieldCollapsible
                title={formatMessage(messages.collapsibleInstructionsEndTitle)}
                name="print_end_multiloc"
                label={formatMessage(messages.customiseEnd)}
                mb="0"
              />
            </Box>
            {formHasLogic && <LogicCheckbox />}
            <PersonalDataCheckbox />
            <FormActions loading={loading} />
          </form>
        </FormProvider>
      </Box>
    </Modal>
  );
};

type Props = {
  phaseId: string;
  open: boolean;
  formType: FormType;
  onClose: () => void;
  // Panel: the new back office's design-system modal.
  variant?: 'panel';
};

export default (props: Props) => {
  const { data: phase } = usePhase(props.phaseId);

  if (!phase) {
    return null;
  }

  return <PDFExportModal phase={phase.data} {...props} />;
};
