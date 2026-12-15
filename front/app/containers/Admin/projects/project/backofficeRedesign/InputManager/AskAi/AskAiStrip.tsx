import React from 'react';

import { router } from 'routes';

import AskAiGroup from 'design-system/AskAiGroup';

import { IPhaseChatData } from 'api/phase_chats/types';
import useChats from 'api/phase_chats/useChats';
import usePhaseChats from 'api/phase_chats/usePhaseChats';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import messages from './messages';
import { openChatIn } from './openChatsStorage';
import OpenChatTab from './OpenChatTab';
import { AskAi } from './useAskAi';
import YourChatsMenu from './YourChatsMenu';

interface Props {
  projectId: string;
  phaseId: string;
  askAi: AskAi;
  // Without questions in the plan there are no chats to show.
  canAsk: boolean;
  // Why the chat can't open, and how to make it possible.
  disabledReason?: string;
  // The plan lacks AI analysis: a lock instead of the star.
  isLocked?: boolean;
}

// The bottom strip of Manage: the open chats as tabs, then Ask AI with New
// chat and Your chats.
const AskAiStrip = ({
  projectId,
  phaseId,
  askAi,
  canAsk,
  disabledReason,
  isLocked = false,
}: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const { state, dispatch, userId } = askAi;
  const isUsable = canAsk && !disabledReason;
  const { data: phaseChats } = usePhaseChats(phaseId, { enabled: isUsable });
  const { data: allChats } = useChats({ enabled: isUsable });
  const chatsHere = phaseChats?.data ?? [];
  const chatsElsewhere = (allChats?.data ?? []).filter(
    (chat) => chat.relationships.phase.data.id !== phaseId
  );
  const chats = [...chatsHere, ...chatsElsewhere];
  // A tab whose chat is gone (deleted elsewhere) is left out.
  const tabs = state.tabs.flatMap((chatId) =>
    chatsHere.filter((chat) => chat.id === chatId)
  );

  const openChat = (chat: IPhaseChatData) => {
    const chatPhaseId = chat.relationships.phase.data.id;
    if (chatPhaseId === phaseId) {
      dispatch({ type: 'openChat', chatId: chat.id });
      return;
    }

    openChatIn(userId, chatPhaseId, chat.id);
    router.navigate({
      to:
        chat.attributes.participation_method === 'proposals'
          ? '/$locale/admin/projects/$projectId/phases/$phaseId/proposals'
          : '/$locale/admin/projects/$projectId/phases/$phaseId/ideas',
      params: {
        locale,
        projectId: chat.relationships.project.data.id,
        phaseId: chatPhaseId,
      },
    });
  };

  return (
    <div className={styles.strip}>
      {isUsable && tabs.length > 0 && (
        <div className={styles.tabs}>
          {tabs.map((chat) => (
            <OpenChatTab
              key={chat.id}
              phaseId={phaseId}
              chat={chat}
              askAi={askAi}
            />
          ))}
        </div>
      )}
      <AskAiGroup
        label={formatMessage(messages.askAi)}
        onPress={() => dispatch({ type: 'pressAskAi' })}
        isOpen={state.visibility === 'open'}
        newChatLabel={formatMessage(messages.newChat)}
        onNewChat={() => dispatch({ type: 'newChat' })}
        chats={
          isUsable && chats.length > 0
            ? {
                label: formatMessage(messages.yourChats),
                menu: (
                  <YourChatsMenu
                    projectId={projectId}
                    phaseId={phaseId}
                    chats={chats}
                    currentChatId={state.chatId}
                    onOpen={openChat}
                  />
                ),
              }
            : undefined
        }
        disabledReason={disabledReason}
        isLocked={isLocked}
      />
    </div>
  );
};

export default AskAiStrip;
