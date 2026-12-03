import React from 'react';

import AlertDialog from 'design-system/AlertDialog';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  count: number;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onConfirm: () => void;
}

/** Confirms deleting responses from the bin, which can't be undone. */
const DeletePermanentlyDialog = ({
  count,
  isOpen,
  onOpenChange,
  onConfirm,
}: Props) => {
  const { formatMessage } = useIntl();

  return (
    <AlertDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={formatMessage(messages.deletePermanentlyTitle, { count })}
      confirmLabel={formatMessage(messages.deletePermanently)}
      onConfirm={() => {
        onConfirm();
        onOpenChange(false);
      }}
    >
      {formatMessage(messages.deletePermanentlyExplanation, { count })}
    </AlertDialog>
  );
};

export default DeletePermanentlyDialog;
