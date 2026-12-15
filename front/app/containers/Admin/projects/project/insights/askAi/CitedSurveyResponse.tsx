import React from 'react';

import useCustomFields from 'api/custom_fields/useCustomFields';
import { IPhaseData } from 'api/phases/types';

import { panelQuestions } from 'containers/Admin/projects/project/backofficeRedesign/SurveyResponseManager/answers';
import CitedResponse from 'containers/Admin/projects/project/backofficeRedesign/SurveyResponseManager/CitedResponse';

interface Props {
  responseId: string;
  phase: IPhaseData;
}

// A survey response an answer cites, with the questions of its survey.
const CitedSurveyResponse = ({ responseId, phase }: Props) => {
  const { data: fields } = useCustomFields({
    projectId: phase.relationships.project.data.id,
    phaseId: phase.id,
  });

  return (
    <CitedResponse
      responseId={responseId}
      questions={panelQuestions(fields ?? [])}
    />
  );
};

export default CitedSurveyResponse;
