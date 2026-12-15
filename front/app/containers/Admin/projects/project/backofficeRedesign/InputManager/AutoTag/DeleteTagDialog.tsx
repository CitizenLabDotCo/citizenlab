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
  isPending: boolean;
  onClose: () => void;
  // The dialog stays open until the caller closes it, once the tag is gone.
  onConfirm: () => void;
}

const DeleteTagDialog = ({ tag, isPending, onClose, onConfirm }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <AlertDialog
      isOpen={!!tag}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title={formatMessage(messages.deleteTag)}
      confirmLabel={formatMessage(messages.deleteTag)}
      isPending={isPending}
      onConfirm={onConfirm}
    >
      {tag && formatMessage(messages.deleteTagExplanation, { tag: tag.name })}
    </AlertDialog>
  );
};

export default DeleteTagDialog;
