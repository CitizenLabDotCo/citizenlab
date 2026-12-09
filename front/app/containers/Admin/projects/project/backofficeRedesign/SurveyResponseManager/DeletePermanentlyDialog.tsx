import React from 'react';

import AlertDialog from 'design-system/AlertDialog';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  title: string;
  explanation: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onConfirm: () => void;
}

/** Confirms deleting inputs from the bin, which can't be undone. */
const DeletePermanentlyDialog = ({
  title,
  explanation,
  isOpen,
  onOpenChange,
  onConfirm,
}: Props) => {
  const { formatMessage } = useIntl();

  return (
    <AlertDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={title}
      confirmLabel={formatMessage(messages.deletePermanently)}
      onConfirm={() => {
        onConfirm();
        onOpenChange(false);
      }}
    >
      {explanation}
    </AlertDialog>
  );
};

export default DeletePermanentlyDialog;
