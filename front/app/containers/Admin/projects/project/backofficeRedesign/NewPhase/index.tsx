import React, { useState } from 'react';

import { IProjectData } from 'api/projects/types';

import Navigate from 'utils/cl-router/Navigate';
import { useSearch } from 'utils/router';

import ProjectWorkspace from '..';
import PhasePreview from '../Phase/PhasePreview';
import SelectMethodModal from '../ProjectSetupPanel/SelectMethodModal';

import CreatePhaseModal from './CreatePhaseModal';
import useOpenNewPhase from './useOpenNewPhase';

interface Props {
  project: IProjectData;
}

// Links to a new phase land here. Without a method it is picked first; then the
// phase's title and dates are asked for, and it is saved and opened. Leaving
// without creating it goes back to the project.
const NewPhase = ({ project }: Props) => {
  const { participation_method, placement } = useSearch({ strict: false });
  const [closed, setClosed] = useState(false);
  const openPhase = useOpenNewPhase();

  const standalone = placement === 'standalone';
  const participationMethod = standalone
    ? 'native_survey'
    : participation_method;

  if (closed) {
    return (
      <Navigate
        to="/admin/projects/$projectId"
        params={{ projectId: project.id }}
        replace
      />
    );
  }

  return (
    <>
      <ProjectWorkspace project={project}>
        <PhasePreview projectId={project.id} />
      </ProjectWorkspace>
      {participationMethod ? (
        <CreatePhaseModal
          projectId={project.id}
          participationMethod={participationMethod}
          standalone={standalone}
          onCancel={() => setClosed(true)}
          onCreated={(phaseId) => openPhase(project.id, phaseId)}
        />
      ) : (
        <SelectMethodModal
          projectId={project.id}
          opened
          onClose={(reason) => {
            if (reason !== 'created') setClosed(true);
          }}
        />
      )}
    </>
  );
};

export default NewPhase;
