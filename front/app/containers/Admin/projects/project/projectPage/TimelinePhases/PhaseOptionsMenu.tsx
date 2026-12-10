import React, { useState } from 'react';

import { colors } from '@citizenlab/cl2-component-library';

import AlertDialog from 'design-system/AlertDialog';
import IconButton from 'design-system/IconButton';

import { IPhaseData } from 'api/phases/types';
import useDeletePhase from 'api/phases/useDeletePhase';
import { isTimelinePhase } from 'api/phases/utils';

import useLocalize from 'hooks/useLocalize';

import placementMessages from 'containers/Admin/projects/_shared/components/PhasePlacement/messages';
import MovePhaseModal from 'containers/Admin/projects/_shared/components/PhasePlacement/MovePhaseModal';
import { canChangePlacement } from 'containers/Admin/projects/_shared/components/PhasePlacement/utils';
import phaseMessages from 'containers/Admin/projects/project/phase/messages';

import { usePageSave } from 'components/admin/PageSaveContext';
import MoreActionsMenu from 'components/UI/MoreActionsMenu';
import TypedDeleteConfirmationModal from 'components/UI/TypedDeleteConfirmationModal';
import typedDeleteConfirmationMessages from 'components/UI/TypedDeleteConfirmationModal/messages';

import { useIntl } from 'utils/cl-intl';
import clHistory from 'utils/cl-router/history';
import { useParams } from 'utils/router';

interface Props {
  projectId: string;
  phase: IPhaseData;
  variant?: 'sidebar' | 'panel';
}

const PhaseOptionsMenu = ({ projectId, phase, variant = 'sidebar' }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const pageSave = usePageSave();
  const { phaseId } = useParams({ strict: false });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const { mutate: deletePhase, isPending: deleting } = useDeletePhase();
  const title = localize(phase.attributes.title_multiloc);

  const handleDelete = () => {
    deletePhase(
      { phaseId: phase.id, projectId },
      {
        onSuccess: () => {
          setShowDeleteModal(false);
          // The open phase no longer exists, so fall back to the project.
          if (phaseId === phase.id) {
            clHistory.push(`/admin/projects/${projectId}`);
          }
        },
      }
    );
  };

  const actions = [
    ...(canChangePlacement(phase)
      ? [
          {
            label: formatMessage(
              isTimelinePhase(phase)
                ? placementMessages.moveToSpotlightSurveys
                : placementMessages.moveToTimeline
            ),
            name: 'move-phase',
            handler: () => setShowMoveModal(true),
          },
        ]
      : []),
    {
      label: formatMessage(phaseMessages.deletePhase),
      name: 'delete-phase',
      handler: () => setShowDeleteModal(true),
    },
  ];

  return (
    <>
      {variant === 'panel' ? (
        // Moving a survey between the timeline and Spotlight happens in the
        // phase itself, so the redesigned rail only offers delete.
        <IconButton
          icon="trash-2-16"
          tone="strong"
          aria-label={formatMessage(phaseMessages.deletePhase)}
          onPress={() => setShowDeleteModal(true)}
          data-cy={`e2e-delete-phase-${phase.id}`}
        />
      ) : (
        <MoreActionsMenu
          showLabel={false}
          color={colors.coolGrey500}
          ideaTitle={title}
          menuRight="-12px"
          data-cy={`e2e-phase-options-${phase.id}`}
          actions={actions}
        />
      )}
      {showMoveModal && (
        <MovePhaseModal
          phase={phase}
          hasUnsavedChanges={pageSave?.dirty}
          onMoved={() => pageSave?.discardAll()}
          onClose={() => setShowMoveModal(false)}
        />
      )}
      {variant === 'panel' ? (
        <AlertDialog
          isOpen={showDeleteModal}
          onOpenChange={setShowDeleteModal}
          title={formatMessage(phaseMessages.deletePhaseDialogTitle)}
          confirmLabel={formatMessage(phaseMessages.deletePhase)}
          confirmationWord={formatMessage(
            typedDeleteConfirmationMessages.confirmationWordDelete
          )}
          isPending={deleting}
          onConfirm={handleDelete}
          confirmDataCy="e2e-confirm-delete-phase"
        >
          {formatMessage(phaseMessages.deletePhaseDialogText)}
        </AlertDialog>
      ) : (
        <TypedDeleteConfirmationModal
          opened={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={handleDelete}
          title={phaseMessages.deletePhaseModalTitle}
          entityName={title}
          mainWarning={phaseMessages.deletePhaseModalWarning}
          confirmationWord={
            typedDeleteConfirmationMessages.confirmationWordDelete
          }
          deleteButtonText={phaseMessages.deletePhaseButtonText}
        />
      )}
    </>
  );
};

export default PhaseOptionsMenu;
