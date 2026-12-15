import React from 'react';

import alertDialogMessages from 'design-system/AlertDialog/messages';
import Button from 'design-system/Button';
import Modal from 'design-system/Modal';
import Text from 'design-system/Text';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

type Props = {
  isSaving: boolean;
  onDiscard: () => void;
  onCancel: () => void;
  onSave: () => void;
  // Shown instead of the usual text when the changes can't be saved; the
  // save button is disabled then.
  cannotSaveMessage?: string;
};

const UnsavedChangesModal = ({
  isSaving,
  onDiscard,
  onCancel,
  onSave,
  cannotSaveMessage,
}: Props) => {
  const { formatMessage } = useIntl();

  return (
    <Modal
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen && !isSaving) onCancel();
      }}
      isCloseDisabled={isSaving}
      size={560}
      title={formatMessage(messages.unsavedChangesTitle)}
      leadingAction={
        <Button variant="quiet" isDisabled={isSaving} onPress={onDiscard}>
          {formatMessage(messages.discardChanges)}
        </Button>
      }
      secondaryAction={{
        label: formatMessage(alertDialogMessages.cancel),
        isDisabled: isSaving,
      }}
      primaryAction={{
        label: formatMessage(messages.saveChanges),
        isPending: isSaving,
        isDisabled: !!cannotSaveMessage,
        onPress: onSave,
      }}
    >
      <Text variant="ui" tone="secondary">
        {cannotSaveMessage ??
          formatMessage(messages.unsavedChangesDescription2)}
      </Text>
    </Modal>
  );
};

export default UnsavedChangesModal;
