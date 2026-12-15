import React, { useState } from 'react';

import Text from 'design-system/Text';

import { IPhaseData, PhasePlacementType } from 'api/phases/types';

import DesignSystemMovePhaseModal from 'containers/Admin/projects/_shared/components/PhasePlacement/DesignSystemMovePhaseModal';
import messages from 'containers/Admin/projects/_shared/components/PhasePlacement/messages';
import { canChangePlacement } from 'containers/Admin/projects/_shared/components/PhasePlacement/utils';

import { useIntl } from 'utils/cl-intl';

import PlacementCard from './PlacementCard';
import PlacementMovedNote from './PlacementMovedNote';

interface Props {
  phase: IPhaseData;
  hasUnsavedChanges: boolean;
  onMoved: (phase: IPhaseData) => void;
}

const SurveyPlacement = ({ phase, hasUnsavedChanges, onMoved }: Props) => {
  const { formatMessage } = useIntl();
  const [opened, setOpened] = useState(false);
  // The placement a move in this session went to, for the line that says so.
  const [movedTo, setMovedTo] = useState<PhasePlacementType>();

  if (!canChangePlacement(phase)) return null;

  return (
    <PlacementCard
      name={`survey-placement-${phase.id}`}
      value={phase.attributes.placement_type}
      disabled={hasUnsavedChanges}
      onChange={() => setOpened(true)}
    >
      {movedTo === phase.attributes.placement_type && (
        <PlacementMovedNote phase={phase} />
      )}
      {hasUnsavedChanges && (
        <Text variant="ui" tone="secondary">
          {formatMessage(messages.moveSaveChangesFirst)}
        </Text>
      )}
      {opened && (
        <DesignSystemMovePhaseModal
          phase={phase}
          onClose={() => setOpened(false)}
          onMoved={(movedPhase) => {
            setMovedTo(movedPhase.attributes.placement_type);
            onMoved(movedPhase);
          }}
        />
      )}
    </PlacementCard>
  );
};

export default SurveyPlacement;
