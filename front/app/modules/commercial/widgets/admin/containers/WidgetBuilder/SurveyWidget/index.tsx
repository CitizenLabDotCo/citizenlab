import React, { useEffect, useState } from 'react';

import { Box, Text, colors } from '@citizenlab/cl2-component-library';
import { FormProvider, useForm } from 'react-hook-form';
import styled from 'styled-components';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import useCommunityMonitorProject from 'api/community_monitor/useCommunityMonitorProject';
import useCustomFields from 'api/custom_fields/useCustomFields';

import useLocalize from 'hooks/useLocalize';

import { SectionField } from 'components/admin/Section';
import Select from 'components/HookForm/Select';
import ButtonWithLink from 'components/UI/ButtonWithLink';
import Modal from 'components/UI/Modal';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from '../../../messages';
import { getSharedDefaultValues } from '../shared';
import SharedFormSections from '../SharedFormSections';
import { StyledCollapse, StyledSection } from '../styles';

import SurveyWidgetPreview from './Preview';

// PROTOTYPE: the settings work, but the preview is drawn here in the front end
// and the HTML code points at a widget address that does not exist yet.

const Container = styled.div`
  display: flex;
`;

const WidgetConfigWrapper = styled.div`
  flex: 1 1 500px;
  display: flex;
  flex-direction: column;
`;

const WidgetTitle = styled.h3``;

const CodeSnippet = styled.textarea`
  word-wrap: break-word;
  font-family: 'Courier New', Courier, monospace;
  background-color: ${colors.grey200};
  border: solid 1px ${colors.borderLight};
  border-radius: 3px;
  padding: 15px;
  margin: 20px 0;
  width: 100%;
  min-height: 160px;
`;

// prototype data
const OTHER_SURVEYS = [
  {
    value: 'mobility',
    label: 'Mobility plan 2027: survey',
    questions: ['How do you usually travel to the city centre?'],
  },
  {
    value: 'parks',
    label: 'Redesign of the central park: survey',
    questions: ['How often do you visit the central park?'],
  },
];

// prototype data
const FALLBACK_MONITOR_QUESTIONS = [
  'City as a place to live',
  'Overall sense of safety',
  'Access to parks, green spaces, and recreational opportunities',
];

const SurveyWidget = () => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { data: appConfig } = useAppConfiguration();
  const core = appConfig?.data.attributes.settings.core;
  const logoUrl = appConfig?.data.attributes.logo?.medium;
  const host = appConfig?.data.attributes.host ?? window.location.host;

  const { data: project } = useCommunityMonitorProject({});
  const { data: customFields } = useCustomFields({
    projectId: project?.data.id,
    phaseId: project?.data.relationships.current_phase?.data?.id,
    publicFields: true,
  });
  const monitorQuestionTitles = customFields
    ?.filter((field) => field.input_type === 'sentiment_linear_scale')
    .map((field) => localize(field.title_multiloc));
  const monitorQuestions = monitorQuestionTitles?.length
    ? monitorQuestionTitles
    : FALLBACK_MONITOR_QUESTIONS;

  const [openedCollapse, setOpenedCollapse] = useState<string | null>(null);
  // The collapse only shows its content after a toggle, so open it once mounted.
  useEffect(() => {
    setOpenedCollapse('content');
  }, []);
  const [codeModalOpened, setCodeModalOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  const methods = useForm<any>({
    defaultValues: {
      ...getSharedDefaultValues(formatMessage, {
        accentColor: core?.color_main,
        textColor: core?.color_text,
      }),
      height: 330,
      headerText: 'Community Monitor',
      headerSubText: 'How do you feel about living here?',
      buttonText: 'Answer all questions',
      survey: 'community_monitor',
      question: '1',
    },
  });
  const values = methods.watch();

  // Another survey has other questions, so start again at its first one.
  const { setValue } = methods;
  useEffect(() => {
    setValue('question', '1');
  }, [values.survey, setValue]);

  const surveyOptions = [
    { value: 'community_monitor', label: 'Community Monitor' },
    ...OTHER_SURVEYS.map(({ value, label }) => ({ value, label })),
  ];
  const questions =
    values.survey === 'community_monitor'
      ? monitorQuestions
      : OTHER_SURVEYS.find((survey) => survey.value === values.survey)
          ?.questions ?? [];
  const questionOptions = questions.map((label, index) => ({
    value: `${index + 1}`,
    label: `${index + 1}. ${label}`,
  }));
  const question = questions[Number(values.question) - 1] ?? questions[0];

  const toggleCollapse = (section: string) =>
    setOpenedCollapse(openedCollapse === section ? null : section);

  const width = Number(values.width) || 320;
  const height = Number(values.height) || 330;
  const code = `<iframe src="https://${host}/widgets/survey?survey=${values.survey}&question=${values.question}&width=${width}&height=${height}" width="${width}" height="${height}" frameborder="0" scrolling="no"></iframe>`;

  const copyCode = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Container>
      <WidgetConfigWrapper>
        <WidgetTitle>
          <FormattedMessage {...messages.settingsTitle} />
        </WidgetTitle>
        <FormProvider {...methods}>
          <form>
            <StyledCollapse
              opened={openedCollapse === 'content'}
              onToggle={() => toggleCollapse('content')}
              label={<FormattedMessage {...messages.titleContent} />}
            >
              <StyledSection>
                <SectionField>
                  <Select
                    name="survey"
                    label="Survey"
                    options={surveyOptions}
                  />
                </SectionField>
                <SectionField>
                  <Select
                    name="question"
                    label="Question to show"
                    options={questionOptions}
                  />
                </SectionField>
                <Text color="textSecondary" fontSize="s" m="0px">
                  Only surveys that are open to everyone, without signing in,
                  can be shown in a widget.
                </Text>
              </StyledSection>
            </StyledCollapse>

            <SharedFormSections
              openedCollapse={openedCollapse}
              onToggleCollapse={toggleCollapse}
            />
          </form>
        </FormProvider>
      </WidgetConfigWrapper>

      <Box ml="40px">
        <WidgetTitle>
          <FormattedMessage {...messages.previewTitle} />
        </WidgetTitle>
        <SurveyWidgetPreview
          width={width}
          height={height}
          siteBgColor={values.siteBgColor}
          bgColor={values.bgColor}
          textColor={values.textColor}
          accentColor={values.accentColor}
          font={values.font}
          fontSize={Number(values.fontSize) || 15}
          showHeader={values.showHeader}
          showLogo={values.showLogo}
          headerText={values.headerText}
          headerSubText={values.headerSubText}
          showFooter={values.showFooter}
          buttonText={values.buttonText}
          logoUrl={logoUrl}
          question={question}
        />
        <Box maxWidth={`${Math.max(width, 320)}px`} mt="12px" mb="24px">
          <Text color="textSecondary" fontSize="s" m="0px">
            A click on an answer opens the survey on your platform in a new tab,
            with that answer already filled in. The response is counted as
            coming from this widget.
          </Text>
        </Box>
        <ButtonWithLink
          onClick={() => setCodeModalOpened(true)}
          buttonStyle="admin-dark"
          icon="code"
        >
          <FormattedMessage {...messages.exportHtmlCodeButton} />
        </ButtonWithLink>
      </Box>

      <Modal
        opened={codeModalOpened}
        close={() => setCodeModalOpened(false)}
        fixedHeight={true}
        ariaLabelledBy="survey-widget-code-title"
      >
        <Box p="30px">
          <h1 id="survey-widget-code-title">
            <FormattedMessage {...messages.htmlCodeTitle} />
          </h1>
          <p>
            <FormattedMessage {...messages.htmlCodeExplanation} />
          </p>
          <CodeSnippet
            readOnly
            value={code}
            onFocus={(e) => e.target.select()}
          />
          <ButtonWithLink
            onClick={copyCode}
            buttonStyle="admin-dark"
            icon={copied ? 'check-circle' : 'copy'}
          >
            {copied ? 'Copied' : 'Copy'}
          </ButtonWithLink>
        </Box>
      </Modal>
    </Container>
  );
};

export default SurveyWidget;
