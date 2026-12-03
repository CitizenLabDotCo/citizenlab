import React, { useState } from 'react';

import Button from 'design-system/Button';
import SelectionBar from 'design-system/SelectionBar';
import Text from 'design-system/Text';

import { useIntl } from 'utils/cl-intl';

import inputManagerMessages from '../InputManager/messages';

import DeletePermanentlyDialog from './DeletePermanentlyDialog';
import messages from './messages';

interface Props {
  responseIds: string[];
  onClear: () => void;
  onRestore: (responseIds: string[]) => void;
  onDeletePermanently: (responseIds: string[]) => void;
  selectAllFailed: boolean;
}

/** The actions on responses selected in the bin. */
const DeletedBatchBar = ({
  responseIds,
  onClear,
  onRestore,
  onDeletePermanently,
  selectAllFailed,
}: Props) => {
  const { formatMessage } = useIntl();
  const [dialogOpen, setDialogOpen] = useState(false);
  const count = responseIds.length;

  return (
    <>
      <SelectionBar count={count} onClearSelection={onClear}>
        {selectAllFailed && (
          <Text as="span" variant="small" tone="danger" role="alert">
            {formatMessage(inputManagerMessages.selectAllFailed)}
          </Text>
        )}
        {/* The icon set has no restore icon yet. */}
        <Button size={28} onPress={() => onRestore(responseIds)}>
          {formatMessage(messages.restore)}
        </Button>
        <Button size={28} icon="trash-2-16" onPress={() => setDialogOpen(true)}>
          {formatMessage(messages.deletePermanently)}
        </Button>
      </SelectionBar>

      <DeletePermanentlyDialog
        count={count}
        isOpen={dialogOpen}
        onOpenChange={setDialogOpen}
        onConfirm={() => onDeletePermanently(responseIds)}
      />
    </>
  );
};

export default DeletedBatchBar;
