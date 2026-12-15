import React, { useState } from 'react';

import AlertDialog from 'design-system/AlertDialog';
import { CommentAction } from 'design-system/CommentRow';

import { DeleteReason, ICommentData } from 'api/comments/types';
import useMarkCommentForDeletion from 'api/comments/useMarkCommentForDeletion';

import { useIntl } from 'utils/cl-intl';
import { usePermission } from 'utils/permissions';

import messages from '../messages';

import PanelCommentDeletionModal from './PanelCommentDeletionModal';

interface Props {
  projectId?: string | null;
  comment: ICommentData;
  onCommentEdit: () => void;
  ideaId: string | undefined;
}

// A moderator's actions on a comment in the back office's idea panel, as links.
// Reporting is left out, since a moderator deletes instead.
const PanelCommentMoreActions = ({
  projectId,
  comment,
  onCommentEdit,
  ideaId,
}: Props) => {
  const { formatMessage } = useIntl();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { mutate: markForDeletion, isPending } = useMarkCommentForDeletion({
    ideaId,
    parentCommentId: comment.relationships.parent.data?.id,
  });

  const canDelete = usePermission({
    item: comment,
    action: 'delete',
    context: { projectId },
  });
  const canEdit = usePermission({
    item: comment,
    action: 'edit',
    context: { projectId },
  });
  // Someone who deletes another person's comment has to say why.
  const needsToJustifyDeletion = usePermission({
    item: comment,
    action: 'justifyDeletion',
    context: { projectId },
  });

  const deleteComment = (reason?: DeleteReason) =>
    markForDeletion(
      { commentId: comment.id, reason },
      { onSuccess: () => setDeleteOpen(false) }
    );

  return (
    <>
      {canEdit && (
        <CommentAction onPress={onCommentEdit}>
          {formatMessage(messages.editComment)}
        </CommentAction>
      )}
      {canDelete && (
        <CommentAction onPress={() => setDeleteOpen(true)}>
          {formatMessage(messages.deleteComment)}
        </CommentAction>
      )}

      {canDelete && needsToJustifyDeletion && (
        <PanelCommentDeletionModal
          isOpen={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onDelete={deleteComment}
          isPending={isPending}
        />
      )}
      {canDelete && !needsToJustifyDeletion && (
        <AlertDialog
          isOpen={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={formatMessage(messages.deleteCommentTitle)}
          confirmLabel={formatMessage(messages.commentDeletionConfirmButton)}
          onConfirm={() => deleteComment()}
          isPending={isPending}
        >
          {formatMessage(messages.confirmCommentDeletion)}
        </AlertDialog>
      )}
    </>
  );
};

export default PanelCommentMoreActions;
