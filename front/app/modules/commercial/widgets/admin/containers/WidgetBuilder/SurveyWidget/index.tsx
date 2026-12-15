import React from 'react';

import { object, string } from 'yup';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import useCommunityMonitorProject from 'api/community_monitor/useCommunityMonitorProject';
import useCustomFields from 'api/custom_fields/useCustomFields';
import usePhase from 'api/phases/usePhase';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import WidgetBuilder from '..';
import { sharedSchemaFields, getSharedDefaultValues } from '../shared';

import Form from './Form';
import Notices from './Notices';
import tracks from './tracks';
import { getWidgetQuestions } from './utils';

const schema = object({
  ...sharedSchemaFields,
  question: string(),
});

const SurveyWidget = () => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { data: appConfig } = useAppConfiguration();
  const { data: project } = useCommunityMonitorProject({});
  const phaseId = project?.data.relationships.current_phase?.data?.id;
  const { data: phase } = usePhase(phaseId);
  const { data: customFields } = useCustomFields({
    projectId: project?.data.id,
    phaseId,
    publicFields: true,
  });

  // The form reads its default values once, so it waits for them.
  if (!project || !phase || !customFields) return null;

  const core = appConfig?.data.attributes.settings.core;
  const questions = getWidgetQuestions(customFields);
  const surveyPath = `/projects/${project.data.attributes.slug}/surveys/new/${phase.data.id}`;
  const surveyTitle = localize(
    phase.data.attributes.native_survey_title_multiloc
  );

  const defaultValues = {
    ...getSharedDefaultValues(formatMessage, {
      accentColor: core?.color_main,
      textColor: core?.color_text,
    }),
    height: 300,
    relativeLink: surveyPath,
    headerText: surveyTitle,
    buttonText: localize(phase.data.attributes.native_survey_button_multiloc),
    question: questions.at(0)?.id,
  };

  return (
    <>
      <Notices phase={phase.data} />
      <WidgetBuilder
        widgetPath="/survey"
        schema={schema}
        defaultValues={defaultValues}
        trackEventName={tracks.clickAdminExportHTML}
      >
        <Form
          questions={questions}
          surveyPath={surveyPath}
          surveyTitle={surveyTitle}
        />
      </WidgetBuilder>
    </>
  );
};

export default SurveyWidget;
