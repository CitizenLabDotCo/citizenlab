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
};

const UnsavedChangesModal = ({
  isSaving,
  onDiscard,
  onCancel,
  onSave,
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
        onPress: onSave,
      }}
    >
      <Text variant="ui" tone="secondary">
        {formatMessage(messages.unsavedChangesDescription2)}
      </Text>
    </Modal>
  );
};

export default UnsavedChangesModal;
