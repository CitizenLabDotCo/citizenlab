import React from 'react';

import ChatTab from 'design-system/ChatTab';

import { IPhaseChatData } from 'api/phase_chats/types';
import { isPending } from 'api/phase_questions/types';
import usePhaseQuestions from 'api/phase_questions/usePhaseQuestions';

import { useIntl } from 'utils/cl-intl';

import { isUnread } from './askAiState';
import chatTitle from './chatTitle';
import messages from './messages';
import { AskAi } from './useAskAi';

interface Props {
  phaseId: string;
  chat: IPhaseChatData;
  askAi: AskAi;
}

// An open chat in the strip. It follows its questions, also while another
// chat is on screen, to show that an answer is coming or has come.
const OpenChatTab = ({ phaseId, chat, askAi }: Props) => {
  const { formatMessage } = useIntl();
  const { state, dispatch } = askAi;
  const { data: questions } = usePhaseQuestions(phaseId, chat.id);
  const turns = questions?.data ?? [];
  const isBusy = turns.some((turn) => isPending(turn.attributes.status));
  const answeredAt = turns
    .map((turn) => turn.attributes.generated_at)
    .filter((date): date is string => !!date)
    .sort()
    .at(-1);

  return (
    <ChatTab
      title={chatTitle(chat, formatMessage(messages.movedSummary))}
      isCurrent={state.visibility === 'open' && state.chatId === chat.id}
      busyLabel={isBusy ? formatMessage(messages.tabAnswering) : undefined}
      unreadLabel={
        isUnread(state, chat.id, answeredAt)
          ? formatMessage(messages.tabNewAnswer)
          : undefined
      }
      onPress={() => dispatch({ type: 'pressTab', chatId: chat.id })}
      closeLabel={formatMessage(messages.closeChat)}
      onClose={() => dispatch({ type: 'closeTab', chatId: chat.id })}
    />
  );
};

export default OpenChatTab;
