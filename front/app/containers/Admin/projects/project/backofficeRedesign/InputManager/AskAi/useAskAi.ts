import { useEffect, useReducer } from 'react';

import useAuthUser from 'api/me/useAuthUser';

import { useFoldTimeline } from '../../ParticipationPanelContext';

import { AskAiAction, askAiReducer, initialAskAiState } from './askAiState';
import { readOpenChats, writeOpenChats } from './openChatsStorage';
import usePanelWidth from './usePanelWidth';

// The Ask AI panel of a Manage view: what it shows, how wide it is, and the
// chats open in the strip, as the manager left them in this phase.
const useAskAi = (phaseId: string) => {
  const { data: authUser } = useAuthUser();
  const userId = authUser?.data.id;
  const foldTimeline = useFoldTimeline();
  const [state, dispatchAction] = useReducer(askAiReducer, undefined, () => ({
    ...initialAskAiState,
    ...readOpenChats(userId, phaseId),
  }));
  const [width, setWidth] = usePanelWidth();
  const { visibility, chatId, tabs, seenAt } = state;

  // The chat opening beside the list folds the timeline.
  const dispatch = (action: AskAiAction) => {
    const opens =
      state.visibility !== 'open' &&
      askAiReducer(state, action).visibility === 'open';
    if (opens) foldTimeline();
    dispatchAction(action);
  };

  useEffect(() => {
    writeOpenChats(userId, phaseId, { visibility, chatId, tabs, seenAt });
  }, [userId, phaseId, visibility, chatId, tabs, seenAt]);

  return { state, dispatch, width, setWidth, userId };
};

export type AskAi = ReturnType<typeof useAskAi>;

export default useAskAi;
