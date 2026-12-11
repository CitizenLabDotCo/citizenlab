import React from 'react';

import useDeleteIdeasPermanently from 'api/ideas/useDeleteIdeasPermanently';
import useRestoreIdeas from 'api/ideas/useRestoreIdeas';

import { useIntl } from 'utils/cl-intl';

import DeletedBatchBar from '../../SurveyResponseManager/DeletedBatchBar';
import messages from '../messages';
import useInputTermLabels from '../useInputTermLabels';

import { BatchFeedback } from './useBatchFeedback';

interface Props {
  ideaIds: string[];
  onFeedback: (feedback: BatchFeedback) => void;
  onClear: () => void;
  /** Runs once the inputs have left the bin, restored or deleted for good. */
  onDone: (ideaIds: string[]) => void;
  selectAllFailed: boolean;
}

/** The actions on inputs selected in the bin, in the phase's input term. */
const DeletedInputsBar = ({
  ideaIds,
  onFeedback,
  onClear,
  onDone,
  selectAllFailed,
}: Props) => {
  const { formatMessage } = useIntl();
  const { termCount } = useInputTermLabels();
  const { mutate: restoreIdeas } = useRestoreIdeas();
  const { mutate: deleteIdeasPermanently } = useDeleteIdeasPermanently();
  const count = ideaIds.length;
  const terms = termCount(count);

  const run =
    (mutate: typeof restoreIdeas, done: string, failed: string) =>
    (ids: string[]) =>
      mutate(ids, {
        onSuccess: () => {
          onFeedback({ state: 'done', message: done });
          onDone(ids);
        },
        onError: () => onFeedback({ state: 'failed', message: failed }),
      });

  return (
    <DeletedBatchBar
      ids={ideaIds}
      onClear={onClear}
      onRestore={run(
        restoreIdeas,
        formatMessage(messages.restoredTerms, { terms }),
        formatMessage(messages.restoreTermsFailed, { terms })
      )}
      onDeletePermanently={run(
        deleteIdeasPermanently,
        formatMessage(messages.deletedTermsPermanently, { terms }),
        formatMessage(messages.batchDeleteFailed, {
          failed: count,
          total: count,
        })
      )}
      selectAllFailed={selectAllFailed}
      dialogTitle={formatMessage(messages.deleteTermsPermanentlyTitle, {
        terms,
      })}
      dialogExplanation={formatMessage(
        messages.deleteTermsPermanentlyExplanation,
        { count }
      )}
    />
  );
};

export default DeletedInputsBar;
