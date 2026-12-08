import React, { ReactNode } from 'react';

import Disclosure from 'design-system/Disclosure';

import { InputTerm, ParticipationMethod } from 'api/phases/types';
import usePhase from 'api/phases/usePhase';

import { hasOfflineImport } from 'containers/Admin/projects/project/backofficeRedesign/InputManager/channels';
import inputManagerMessages from 'containers/Admin/projects/project/backofficeRedesign/InputManager/messages';
import OfflineFormsButton from 'containers/Admin/projects/project/backofficeRedesign/InputManager/SideColumn/OfflineFormsButton';
import InputTagsCard from 'containers/Admin/projects/project/backofficeRedesign/InputTags/InputTagsCard';
import inputFormMessages from 'containers/Admin/projects/project/inputForm/messages';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import { getMethodConfig } from 'utils/configs/participationMethodConfig';

import PanelField from '../../../PanelField';
import DemographicsCard from '../DemographicsCard';

import FormQuestionsCard from './FormQuestionsCard';
import formTitle from './formTitle';
import messages from './messages';

const getFormTitle = (survey: boolean, inputTerm: InputTerm | undefined) => {
  if (survey) return messages.surveyForm;
  return inputTerm ? formTitle(inputTerm) : inputFormMessages.inputForm;
};

interface Props {
  projectId: string;
  participationMethod: ParticipationMethod;
  phaseId?: string;
  inputTerm?: InputTerm;
  /** Survey options already shows the form and offline collection. */
  formInSurveyOptions: boolean;
  /** Before the first save: saves the phase, then opens its form. */
  draftQuestionsAction?: ReactNode;
}

const FormSection = ({
  projectId,
  participationMethod,
  phaseId,
  inputTerm,
  formInSurveyOptions,
  draftQuestionsAction,
}: Props) => {
  const { formatMessage } = useIntl();
  const { data: phase } = usePhase(phaseId);

  const formEditor = getMethodConfig(participationMethod).formEditor;

  // Methods that collect no submissions have no form to build here.
  if (formEditor === null) return null;

  const survey = formEditor === 'surveyEditor';
  const title = formatMessage(getFormTitle(survey, inputTerm));

  if (formInSurveyOptions) {
    return null;
  }

  return (
    <>
      {phaseId ? (
        <FormQuestionsCard
          projectId={projectId}
          phaseId={phaseId}
          title={title}
          titleTooltip={
            survey ? undefined : (
              <FormattedMessage
                {...messages.inputFormTooltip}
                values={{ term: inputTerm ?? 'other' }}
              />
            )
          }
          survey={survey}
        />
      ) : (
        <Disclosure
          header="static"
          title={title}
          actions={draftQuestionsAction}
        />
      )}

      {!survey && <InputTagsCard projectId={projectId} inputTerm={inputTerm} />}
      {/* Managers tag a survey's responses with the project's tags. */}
      {phaseId && participationMethod === 'native_survey' && (
        <InputTagsCard projectId={projectId} inputTerm="response" />
      )}
      {phaseId && !survey && (
        <DemographicsCard projectId={projectId} phaseId={phaseId} />
      )}

      {/* Survey responses aren't managed in Manage, so their offline forms
          stay here. */}
      {phase && survey && hasOfflineImport(phase.data) && (
        <PanelField
          label={formatMessage(inputManagerMessages.offlineCollection)}
          labelTooltip={
            <FormattedMessage {...messages.offlineCollectionTooltip} />
          }
        >
          <OfflineFormsButton phase={phase.data} />
        </PanelField>
      )}
    </>
  );
};

export default FormSection;
