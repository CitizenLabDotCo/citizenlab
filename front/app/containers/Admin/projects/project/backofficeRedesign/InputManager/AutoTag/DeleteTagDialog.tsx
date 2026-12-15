import React from 'react';

import AlertDialog from 'design-system/AlertDialog';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

export interface TagToDelete {
  id: string;
  name: string;
}

interface Props {
  // The tag whose delete waits for confirmation; none closes the dialog.
  tag: TagToDelete | null;
  onClose: () => void;
  onConfirm: (tag: TagToDelete) => void;
}

// A tag is deleted once confirmed, as on the project's tag screens: no undo.
const DeleteTagDialog = ({ tag, onClose, onConfirm }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <AlertDialog
      isOpen={!!tag}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title={formatMessage(messages.deleteTag)}
      confirmLabel={formatMessage(messages.deleteTag)}
      onConfirm={() => {
        if (tag) onConfirm(tag);
        onClose();
      }}
    >
      {tag && formatMessage(messages.deleteTagExplanation, { tag: tag.name })}
    </AlertDialog>
  );
};

export default DeleteTagDialog;
