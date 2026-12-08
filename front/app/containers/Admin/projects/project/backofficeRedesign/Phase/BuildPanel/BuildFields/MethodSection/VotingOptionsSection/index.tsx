import React from 'react';

import usePhase from 'api/phases/usePhase';

import VotingOptionsCard from './VotingOptionsCard';

interface Props {
  projectId: string;
  phaseId: string;
}

const VotingOptionsSection = ({ projectId, phaseId }: Props) => {
  const { data: phase } = usePhase(phaseId);

  if (!phase) return null;

  return <VotingOptionsCard projectId={projectId} phase={phase.data} />;
};

export default VotingOptionsSection;
