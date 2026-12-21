import React from 'react';

import { Button, Box, Text } from '@citizenlab/cl2-component-library';
import { MessageDescriptor } from 'react-intl';

import Modal from 'components/UI/Modal';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

type Props = {
  opened: boolean;
  close: () => void;
  onDelete: () => void;
  // What deleting does to the logic, one sentence each.
  explanations: MessageDescriptor[];
  // Instead of "Are you sure you want to delete it?", when what changes isn't
  // deleted, like a scale's maximum.
  confirmQuestion?: MessageDescriptor;
  closeOnClickOutside?: boolean;
  returnFocusRef?: React.RefObject<HTMLElement>;
};

// Asks to confirm deleting a question, answer option, statement or page that
// logic uses, or lowering the maximum of a scale whose answers it uses.
const LogicDeletionModal = ({
  opened,
  close,
  onDelete,
  explanations,
  confirmQuestion = messages.confirmQuestion,
  closeOnClickOutside,
  returnFocusRef,
}: Props) => {
  const { formatMessage } = useIntl();
  return (
    <Modal
      opened={opened}
      close={close}
      closeOnClickOutside={closeOnClickOutside}
      returnFocusRef={returnFocusRef}
      width={520}
      header={formatMessage(messages.confirmDeletion)}
      footer={
        <Box display="flex" justifyContent="flex-end" gap="8px" width="100%">
          <Button buttonStyle="secondary-outlined" onClick={close}>
            {formatMessage(messages.cancel)}
          </Button>
          <Button
            data-cy="e2e-confirm-delete-with-logic"
            buttonStyle="delete"
            onClick={() => {
              close();
              onDelete();
            }}
          >
            {formatMessage(messages.delete)}
          </Button>
        </Box>
      }
    >
      <Box p="24px">
        {explanations.map((explanation) => (
          <Text key={explanation.id} m="0" mb="12px">
            {formatMessage(explanation)}
          </Text>
        ))}
        <Text m="0" fontWeight="bold">
          {formatMessage(confirmQuestion)}
        </Text>
      </Box>
    </Modal>
  );
};

export default LogicDeletionModal;
