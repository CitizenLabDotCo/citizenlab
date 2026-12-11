import React, { ReactNode } from 'react';

import { Modal as AriaModal, ModalOverlay } from 'react-aria-components';

import modalStyles from '../Modal/Modal.module.css';

import AlertDialogLayout from './AlertDialogLayout';
import '../tokens.css';

type AlertDialogProps = {
  // The label of the action that opened it, e.g. "Delete project".
  title: ReactNode;
  // What is lost, and that it cannot be undone.
  children: ReactNode;
  confirmLabel: ReactNode;
  onConfirm: () => void;
  isPending?: boolean;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  confirmId?: string;
  confirmDataCy?: string;
  // For what is hardest to undo: the action stays off until this word is typed.
  confirmationWord?: string;
  // Why the action failed, under the text; the dialog stays open to try again.
  errorMessage?: ReactNode;
};

// Only for a destructive action that cannot be undone. Focus starts on Cancel.
const AlertDialog = ({
  title,
  children,
  confirmLabel,
  onConfirm,
  isPending,
  isOpen,
  onOpenChange,
  confirmId,
  confirmDataCy,
  confirmationWord,
  errorMessage,
}: AlertDialogProps) => (
  <ModalOverlay
    isOpen={isOpen}
    onOpenChange={onOpenChange}
    className={modalStyles.overlay}
  >
    <AriaModal className={`${modalStyles.modal} ${modalStyles.size440}`}>
      <AlertDialogLayout
        title={title}
        confirmLabel={confirmLabel}
        onConfirm={onConfirm}
        isPending={isPending}
        confirmId={confirmId}
        confirmDataCy={confirmDataCy}
        confirmationWord={confirmationWord}
        errorMessage={errorMessage}
      >
        {children}
      </AlertDialogLayout>
    </AriaModal>
  </ModalOverlay>
);

export default AlertDialog;
