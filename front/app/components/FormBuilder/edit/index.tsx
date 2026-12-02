import React, { useMemo } from 'react';

import { Spinner } from '@citizenlab/cl2-component-library';
import { createPortal } from 'react-dom';

import { IFlatCustomField } from 'api/custom_fields/types';
import usePhase from 'api/phases/usePhase';
import useSubmissionsCount from 'api/submission_count/useSubmissionCount';

import { type TypedLinkProps } from 'utils/cl-router/Link';
import { useParams } from 'utils/router';

import { FormBuilderConfig, resolveFormBuilderConfig } from '../utils';

import FormEdit from './FormEdit';

type FormBuilderPageProps = {
  builderConfig: FormBuilderConfig;
  formCustomFields: IFlatCustomField[] | undefined;
  goBackUrl: string;
  viewFormLink: TypedLinkProps;
};

const FormBuilderPage = ({
  builderConfig,
  formCustomFields,
  goBackUrl,
  viewFormLink,
}: FormBuilderPageProps) => {
  const modalPortalElement = document.getElementById('modal-portal');
  const { phaseId } = useParams({ strict: false });
  const { data: submissionCount } = useSubmissionsCount({
    phaseId,
  });
  const { data: phase } = usePhase(phaseId);
  // Memoized: the canvas rows get it and are memoized too.
  const resolvedBuilderConfig = useMemo(
    () =>
      phase
        ? resolveFormBuilderConfig(builderConfig, phase.data, goBackUrl)
        : undefined,
    [builderConfig, phase, goBackUrl]
  );

  if (!phase || !resolvedBuilderConfig) {
    return null;
  }

  if (!formCustomFields || !submissionCount) {
    return <Spinner />;
  }

  return modalPortalElement
    ? createPortal(
        <FormEdit
          initialFields={formCustomFields}
          phase={phase.data}
          builderConfig={resolvedBuilderConfig}
          totalSubmissions={submissionCount.data.attributes.totalSubmissions}
          viewFormLink={viewFormLink}
        />,
        modalPortalElement
      )
    : null;
};

export default FormBuilderPage;
