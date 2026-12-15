import React, { useState } from 'react';

import Banner from 'design-system/Banner';
import Button from 'design-system/Button';
import Modal from 'design-system/Modal';
import Text from 'design-system/Text';

import { IPhaseData } from 'api/phases/types';

import useLocalize from 'hooks/useLocalize';

import useApiErrorText from 'components/admin/MultilocFields/useApiErrorText';

import { useIntl } from 'utils/cl-intl';

import DesignSystemMovePhaseDates from './DesignSystemMovePhaseDates';
import styles from './DesignSystemMovePhaseModal.module.css';
import messages from './messages';
import useMoveNotices from './useMoveNotices';
import usePhasePlacementMove from './usePhasePlacementMove';

interface Props {
  phase: IPhaseData;
  onClose: () => void;
  onMoved: (phase: IPhaseData) => void;
}

// The redesigned back office's way to move a survey between the timeline and
// spotlight. MovePhaseModal does the same for the old screens.
const DesignSystemMovePhaseModal = ({ phase, onClose, onMoved }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const apiErrorText = useApiErrorText();
  const [datesOpened, setDatesOpened] = useState(false);
  const placementMove = usePhasePlacementMove(phase);
  const notices = useMoveNotices(placementMove.draftPhase, placementMove);
  const { onTimeline, loaded, blocked, isPending, errors, errorPhase } =
    placementMove;
  // Dates never change by themselves: with a conflict they open at once.
  const editingDates =
    !onTimeline && (datesOpened || blocked || placementMove.datesChanged);

  const errorTexts = [
    errorPhase &&
      formatMessage(messages.phaseUpdateFailed, {
        phaseName: localize(errorPhase.attributes.title_multiloc),
      }),
    apiErrorText(errors?.base),
    apiErrorText(errors?.participation_method),
    apiErrorText(errors?.end_at),
    apiErrorText(errors?.start_at),
    errors &&
      'previous_phase' in errors &&
      formatMessage(messages.previousPhaseError),
  ].filter((text): text is string => !!text);

  const close = () => {
    if (!isPending) onClose();
  };
  const confirm = () =>
    placementMove.move({
      onSuccess: (updatedPhase) => {
        onMoved(updatedPhase);
        onClose();
      },
    });

  return (
    <Modal
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) close();
      }}
      isCloseDisabled={isPending}
      height="hug"
      title={formatMessage(
        onTimeline
          ? messages.moveToSpotlightSurveysTitle
          : messages.moveToTimelineTitle
      )}
      secondaryAction={{
        label: formatMessage(messages.cancelButton),
        onPress: close,
        isDisabled: isPending,
      }}
      primaryAction={{
        label: formatMessage(
          onTimeline ? messages.confirmButton : messages.moveToTimeline
        ),
        onPress: confirm,
        isPending,
        isDisabled: !loaded || blocked,
        'data-cy': 'e2e-phase-placement-confirm',
      }}
    >
      <div className={styles.body}>
        <Text variant="ui" tone="secondary">
          {formatMessage(
            onTimeline
              ? messages.moveToSpotlightSurveysExplanation
              : messages.moveToTimelineExplanation
          )}
        </Text>

        {placementMove.loadFailed && (
          <Banner
            tone="error"
            action={
              <Button
                size={28}
                isPending={placementMove.retrying}
                onPress={placementMove.retryLoading}
              >
                {formatMessage(messages.retryLoading)}
              </Button>
            }
          >
            {formatMessage(messages.loadFailed)}
          </Banner>
        )}

        {notices.length > 0 && (
          <Banner tone="info">
            {notices.length === 1 ? (
              notices[0]
            ) : (
              <ul className={styles.notices}>
                {notices.map((notice) => (
                  <li key={notice}>{notice}</li>
                ))}
              </ul>
            )}
          </Banner>
        )}

        {editingDates ? (
          <DesignSystemMovePhaseDates placementMove={placementMove} />
        ) : (
          !onTimeline && (
            <div>
              <Button isDisabled={!loaded} onPress={() => setDatesOpened(true)}>
                {formatMessage(messages.changeDatesButton)}
              </Button>
            </div>
          )
        )}

        {errorTexts.length > 0 && (
          <Banner tone="error">
            {errorTexts.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </Banner>
        )}

        {blocked && (
          <Text variant="small" tone="secondary" role="status">
            {formatMessage(messages.resolveDateConflicts, {
              count: placementMove.dateConflictCount,
            })}
          </Text>
        )}
      </div>
    </Modal>
  );
};

export default DesignSystemMovePhaseModal;
