import React, { useState } from 'react';

import Button from 'design-system/Button';
import SelectionBar from 'design-system/SelectionBar';
import Text from 'design-system/Text';

import { useIntl } from 'utils/cl-intl';

import inputManagerMessages from '../InputManager/messages';

import DeletePermanentlyDialog from './DeletePermanentlyDialog';
import messages from './messages';

interface Props {
  ids: string[];
  onClear: () => void;
  onRestore: (ids: string[]) => void;
  onDeletePermanently: (ids: string[]) => void;
  selectAllFailed: boolean;
  /** The confirmation before deleting for good, in the input's own words. */
  dialogTitle: string;
  dialogExplanation: string;
}

/** The actions on inputs selected in the bin. */
const DeletedBatchBar = ({
  ids,
  onClear,
  onRestore,
  onDeletePermanently,
  selectAllFailed,
  dialogTitle,
  dialogExplanation,
}: Props) => {
  const { formatMessage } = useIntl();
  const [dialogOpen, setDialogOpen] = useState(false);
  const count = ids.length;

  return (
    <>
      <SelectionBar count={count} onClearSelection={onClear}>
        {selectAllFailed && (
          <Text as="span" variant="small" tone="danger" role="alert">
            {formatMessage(inputManagerMessages.selectAllFailed)}
          </Text>
        )}
        {/* The icon set has no restore icon yet. */}
        <Button size={28} isCompact onPress={() => onRestore(ids)}>
          {formatMessage(messages.restore)}
        </Button>
        <Button
          size={28}
          isCompact
          icon="trash-2-16"
          onPress={() => setDialogOpen(true)}
        >
          {formatMessage(messages.deletePermanently)}
        </Button>
      </SelectionBar>

      <DeletePermanentlyDialog
        title={dialogTitle}
        explanation={dialogExplanation}
        isOpen={dialogOpen}
        onOpenChange={setDialogOpen}
        onConfirm={() => onDeletePermanently(ids)}
      />
    </>
  );
};

export default DeletedBatchBar;
