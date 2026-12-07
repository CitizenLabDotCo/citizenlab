import React, { Suspense } from 'react';

import usePhase from 'api/phases/usePhase';
import { IProject } from 'api/projects/types';

import useLocalize from 'hooks/useLocalize';

import FormPageLayout from 'components/CustomFieldsForm/Page/FormPageLayout';

import IdeasNewSurveyMeta from '../IdeasNewSurveyMeta';

import SurveyHeading from './SurveyHeading';

const SurveyForm = React.lazy(
  () => import('components/CustomFieldsForm/SurveyForm')
);

interface Props {
  project: IProject;
  phaseId: string;
}

const IdeasNewSurveyForm = ({ project, phaseId }: Props) => {
  const localize = useLocalize();

  const { data: phaseData } = usePhase(phaseId);

  const phase = phaseData?.data;

  if (!phase) {
    return null;
  }

  const heading = (
    <SurveyHeading
      titleText={localize(phase.attributes.native_survey_title_multiloc)}
      phaseId={phaseId}
      bordered={false}
    />
  );

  return (
    <>
      <IdeasNewSurveyMeta
        project={project}
        surveyTitle={localize(phase.attributes.native_survey_title_multiloc)}
      />
      <Suspense
        // The page frame, until the form (which renders its own) is loaded.
        fallback={
          <FormPageLayout
            usingMapView={false}
            mainId="e2e-idea-new-page"
            heading={heading}
          >
            {null}
          </FormPageLayout>
        }
      >
        <SurveyForm
          projectId={project.data.id}
          phaseId={phaseId}
          participationMethod={'native_survey'}
          mainId="e2e-idea-new-page"
          heading={heading}
        />
      </Suspense>
    </>
  );
};

export default IdeasNewSurveyForm;
