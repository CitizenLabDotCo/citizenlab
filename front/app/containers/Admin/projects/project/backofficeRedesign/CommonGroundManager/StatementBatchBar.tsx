import React, { useState } from 'react';

import AlertDialog from 'design-system/AlertDialog';
import IconButton from 'design-system/IconButton';
import SelectionBar from 'design-system/SelectionBar';
import Text from 'design-system/Text';

import { IIdeaData } from 'api/ideas/types';

import warningModalMessages from 'components/WarningModal/messages';

import { useIntl } from 'utils/cl-intl';

import useBatchActions from '../InputManager/BatchBar/useBatchActions';
import { BatchFeedback } from '../InputManager/BatchBar/useBatchFeedback';
import managerMessages from '../InputManager/messages';

import 'design-system/tokens.css';

interface Props {
  ideas: IIdeaData[];
  onClear: () => void;
  onFeedback: (feedback: BatchFeedback) => void;
  onDeleted: (ideaIds: string[]) => void;
  selectAllFailed: boolean;
}

const StatementBatchBar = ({
  ideas,
  onClear,
  onFeedback,
  onDeleted,
  selectAllFailed,
}: Props) => {
  const { formatMessage } = useIntl();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const { deleteAll, isDeleting } = useBatchActions({
    ideas,
    inputTerm: 'statement',
    onFeedback,
    onDeleted: (ideaIds) => {
      setDeleteModalOpen(false);
      onDeleted(ideaIds);
    },
  });

  const isSingle = ideas.length === 1;

  return (
    <>
      <SelectionBar count={ideas.length} onClearSelection={onClear}>
        {selectAllFailed && (
          <Text as="span" variant="small" tone="danger" role="alert">
            {formatMessage(managerMessages.selectAllFailed)}
          </Text>
        )}

        <IconButton
          variant="bordered"
          icon="trash-2-16"
          aria-label={
            isSingle
              ? formatMessage(managerMessages.delete)
              : formatMessage(managerMessages.deleteTerms, {
                  inputTerm: 'statement',
                  count: ideas.length,
                })
          }
          onPress={() => setDeleteModalOpen(true)}
        />
      </SelectionBar>

      <AlertDialog
        isOpen={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        isPending={isDeleting}
        title={
          isSingle
            ? formatMessage(managerMessages.deleteTermTitle, {
                inputTerm: 'statement',
              })
            : formatMessage(managerMessages.deleteTermsTitle3, {
                inputTerm: 'statement',
                count: ideas.length,
              })
        }
        confirmLabel={formatMessage(warningModalMessages.confirm)}
        onConfirm={deleteAll}
      >
        {isSingle
          ? formatMessage(managerMessages.deleteTermExplanation, {
              inputTerm: 'statement',
            })
          : formatMessage(managerMessages.deleteTermsExplanation, {
              inputTerm: 'statement',
            })}
      </AlertDialog>
    </>
  );
};

export default StatementBatchBar;
