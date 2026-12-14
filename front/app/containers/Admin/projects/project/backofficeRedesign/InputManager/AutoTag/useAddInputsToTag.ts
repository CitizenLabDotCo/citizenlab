import { RefObject } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import fetchAllIdeas from 'api/ideas/fetchAllIdeas';
import { IIdeaQueryParameters } from 'api/ideas/types';

import { useIntl } from 'utils/cl-intl';

import updateIdeas from '../BatchBar/updateIdeas';
import useBatchFeedback from '../BatchBar/useBatchFeedback';
import managerMessages from '../messages';
import { topicIds } from '../utils';

import messages from './messages';

/**
 * Puts a project tag on the ticked inputs, else on all the listed ones, as the
 * batch bar adds a tag, and says how it went in the Tags card.
 */
const useAddInputsToTag = ({
  listFilters,
  selectedIds,
  inputTerm,
  container,
}: {
  listFilters: IIdeaQueryParameters<string | string[]>;
  selectedIds: string[];
  inputTerm: string;
  // Gets focus back when the status goes.
  container: RefObject<HTMLElement>;
}) => {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const { feedback, setFeedback, dismiss } = useBatchFeedback(container);

  const add = async (tag: { id: string; label: string }) => {
    setFeedback({
      state: 'busy',
      message: formatMessage(managerMessages.batchTagAdding, {
        tag: tag.label,
      }),
    });

    try {
      const ideas = await fetchAllIdeas(
        selectedIds.length > 0
          ? { ...listFilters, ideas: selectedIds }
          : listFilters
      );
      const targets = ideas.filter((idea) => !topicIds(idea).includes(tag.id));
      const updated = await updateIdeas(queryClient, targets, (idea) => ({
        topic_ids: [...topicIds(idea), tag.id],
      }));

      setFeedback(
        updated.length < targets.length
          ? {
              state: 'failed',
              message: formatMessage(managerMessages.batchUpdateFailed, {
                failed: targets.length - updated.length,
                total: targets.length,
              }),
            }
          : {
              state: 'done',
              message: formatMessage(managerMessages.batchTagAddedDone, {
                tag: tag.label,
                inputTerm,
                count: updated.length,
              }),
            }
      );
    } catch {
      setFeedback({
        state: 'failed',
        message: formatMessage(messages.addInputsFailed),
      });
    }
  };

  return { add, feedback, dismiss };
};

export default useAddInputsToTag;
