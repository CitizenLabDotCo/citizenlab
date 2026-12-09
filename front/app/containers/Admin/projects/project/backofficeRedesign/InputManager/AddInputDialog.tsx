import React from 'react';

import useAddIdea from 'api/ideas/useAddIdea';
import { IPhaseData } from 'api/phases/types';
import useProjectById from 'api/projects/useProjectById';

import AddInputModal from 'containers/Admin/projects/project/backofficeRedesign/Phase/BuildPanel/BuildFields/MethodSection/AddInputModal';
import FullFormLink from 'containers/Admin/projects/project/backofficeRedesign/Phase/BuildPanel/BuildFields/MethodSection/FullFormLink';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  phase: IPhaseData;
  onClose: () => void;
}

// Adds an input to the phase on a resident's behalf, published at once.
const AddInputDialog = ({ phase, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const { mutateAsync: addIdea } = useAddIdea();
  const { data: project } = useProjectById(phase.relationships.project.data.id);

  return (
    <AddInputModal
      phaseId={phase.id}
      kind="input"
      header={formatMessage(messages.addInput, {
        inputTerm: phase.attributes.input_term,
      })}
      fullFormLink={
        project && (
          <FullFormLink
            to="/projects/$slug/ideas/new/$phaseId"
            params={{
              slug: project.data.attributes.slug,
              phaseId: phase.id,
            }}
          />
        )
      }
      onSubmit={(values) =>
        addIdea({
          phaseId: phase.id,
          requestBody: { ...values, publication_status: 'published' },
        })
      }
      onClose={onClose}
    />
  );
};

export default AddInputDialog;
