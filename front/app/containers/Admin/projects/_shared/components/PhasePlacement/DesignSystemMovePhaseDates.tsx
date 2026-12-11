import React from 'react';

import Text from 'design-system/Text';

import { useIntl } from 'utils/cl-intl';

import DesignSystemMovePhaseDateRow from './DesignSystemMovePhaseDateRow';
import styles from './DesignSystemMovePhaseModal.module.css';
import messages from './messages';
import { PhasePlacementMove } from './usePhasePlacementMove';
import { getPhaseDateErrors } from './utils';

interface Props {
  placementMove: PhasePlacementMove;
}

const DesignSystemMovePhaseDates = ({ placementMove }: Props) => {
  const { formatMessage } = useIntl();
  const { proposedTimeline, draftPhase, changeDates, isPending } =
    placementMove;

  return (
    <fieldset disabled={isPending} className={styles.dates}>
      <Text variant="small" tone="secondary">
        {formatMessage(messages.editTimelineDates)}
      </Text>
      {proposedTimeline.map((phase) => (
        <DesignSystemMovePhaseDateRow
          key={phase.id}
          phase={phase}
          defaultOpen={phase.id === draftPhase.id}
          errors={getPhaseDateErrors(phase, proposedTimeline)}
          onChange={(dates) => changeDates(phase.id, dates)}
        />
      ))}
    </fieldset>
  );
};

export default DesignSystemMovePhaseDates;
