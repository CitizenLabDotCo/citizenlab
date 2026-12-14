import React, { useState } from 'react';

import IconButton from 'design-system/IconButton';
import SelectionBar from 'design-system/SelectionBar';
import Text from 'design-system/Text';

import useUpdateIdeaTags from 'api/idea_tags/useUpdateIdeaTags';

import { useIntl } from 'utils/cl-intl';

import { BatchFeedback } from '../InputManager/BatchBar/useBatchFeedback';
import inputManagerMessages from '../InputManager/messages';
import NotSpamButton from '../InputManager/NotSpamButton';
import { Option } from '../InputManager/OptionList';
import useTagOptions from '../InputManager/useTagOptions';

import BatchTagMenu from './BatchTagMenu';
import DeleteResponsesDialog from './DeleteResponsesDialog';
import messages from './messages';

interface Props {
  projectId: string;
  responseIds: string[];
  onClear: () => void;
  onDelete: (responseIds: string[]) => void;
  /** Whether a selected response may be likely spam. */
  canMarkNotSpam: boolean;
  onFeedback: (feedback: BatchFeedback) => void;
  selectAllFailed: boolean;
  onTagsChanged: (responseIds: string[]) => void;
}

const ResponseBatchBar = ({
  projectId,
  responseIds,
  onClear,
  onDelete,
  canMarkNotSpam,
  onFeedback,
  selectAllFailed,
  onTagsChanged,
}: Props) => {
  const { formatMessage } = useIntl();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const tagOptions = useTagOptions(projectId);
  const { mutate: updateTags } = useUpdateIdeaTags();
  const count = responseIds.length;

  const changeTag = (tag: Option, change: 'add' | 'remove') => {
    const adding = change === 'add';
    onFeedback({
      state: 'busy',
      message: formatMessage(
        adding
          ? inputManagerMessages.batchTagAdding
          : inputManagerMessages.batchTagRemoving,
        { tag: tag.label }
      ),
    });
    updateTags(
      {
        ideaIds: responseIds,
        addTagIds: adding ? [tag.value] : [],
        removeTagIds: adding ? [] : [tag.value],
      },
      {
        onSuccess: () => {
          onFeedback({
            state: 'done',
            message: formatMessage(
              adding
                ? inputManagerMessages.batchTagAddedDone
                : inputManagerMessages.batchTagRemovedDone,
              { tag: tag.label, inputTerm: 'response', count }
            ),
          });
          onTagsChanged(responseIds);
        },
        onError: () =>
          onFeedback({
            state: 'failed',
            message: formatMessage(inputManagerMessages.batchUpdateFailed, {
              failed: count,
              total: count,
            }),
          }),
      }
    );
  };

  return (
    <>
      <SelectionBar count={count} onClearSelection={onClear}>
        {selectAllFailed && (
          <Text as="span" variant="small" tone="danger" role="alert">
            {formatMessage(inputManagerMessages.selectAllFailed)}
          </Text>
        )}

        <BatchTagMenu
          label={formatMessage(inputManagerMessages.addTag)}
          icon="tag-16"
          tagOptions={tagOptions}
          onSelect={(tag) => changeTag(tag, 'add')}
        />
        <BatchTagMenu
          label={formatMessage(messages.removeTag)}
          icon="x-16"
          tagOptions={tagOptions}
          onSelect={(tag) => changeTag(tag, 'remove')}
        />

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
