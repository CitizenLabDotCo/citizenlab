import React, { useState } from 'react';

import IconButton from 'design-system/IconButton';
import SelectionBar from 'design-system/SelectionBar';
import Text from 'design-system/Text';

import { useIntl } from 'utils/cl-intl';

import { BatchFeedback } from '../InputManager/BatchBar/useBatchFeedback';
import inputManagerMessages from '../InputManager/messages';
import NotSpamButton from '../InputManager/NotSpamButton';

import DeleteResponsesDialog from './DeleteResponsesDialog';

interface Props {
  responseIds: string[];
  onClear: () => void;
  onDelete: (responseIds: string[]) => void;
  /** Whether a selected response may be likely spam. */
  canMarkNotSpam: boolean;
  onFeedback: (feedback: BatchFeedback) => void;
  selectAllFailed: boolean;
}

const ResponseBatchBar = ({
  responseIds,
  onClear,
  onDelete,
  canMarkNotSpam,
  onFeedback,
  selectAllFailed,
}: Props) => {
  const { formatMessage } = useIntl();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const count = responseIds.length;

  return (
    <>
      <SelectionBar count={count} onClearSelection={onClear}>
        {selectAllFailed && (
          <Text as="span" variant="small" tone="danger" role="alert">
            {formatMessage(inputManagerMessages.selectAllFailed)}
          </Text>
        )}

        {canMarkNotSpam && (
          <NotSpamButton
            ideaIds={responseIds}
            onFeedback={onFeedback}
            onDone={onClear}
            isCompact
          />
        )}

        <IconButton
          variant="bordered"
          icon="trash-2-16"
          aria-label={formatMessage(inputManagerMessages.deleteTerms, {
            inputTerm: 'response',
            count,
          })}
          onPress={() => setDeleteDialogOpen(true)}
        />
      </SelectionBar>

      <DeleteResponsesDialog
        count={count}
        isOpen={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={() => onDelete(responseIds)}
      />
    </>
  );
};

export default ResponseBatchBar;
