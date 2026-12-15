import React from 'react';

import AlertDialog from 'design-system/AlertDialog';

import { useIntl } from 'utils/cl-intl';

import inputManagerMessages from '../InputManager/messages';

import messages from './messages';

interface Props {
  count: number;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onConfirm: () => void;
  // Another delete is still running: confirming waits until it is done.
  isPending?: boolean;
}

const DeleteResponsesDialog = ({
  count,
  isOpen,
  onOpenChange,
  onConfirm,
  isPending,
}: Props) => {
  const { formatMessage } = useIntl();

  return (
    <AlertDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isPending={isPending}
      title={
        count === 1
          ? formatMessage(inputManagerMessages.deleteTermTitle, {
              inputTerm: 'response',
            })
          : formatMessage(inputManagerMessages.deleteTermsTitle3, {
              inputTerm: 'response',
              count,
            })
      }
      confirmLabel={formatMessage(inputManagerMessages.delete)}
      onConfirm={() => {
        onConfirm();
        onOpenChange(false);
      }}
    >
      {formatMessage(messages.deleteResponsesExplanation2, { count })}
    </AlertDialog>
  );
};

export default DeleteResponsesDialog;
