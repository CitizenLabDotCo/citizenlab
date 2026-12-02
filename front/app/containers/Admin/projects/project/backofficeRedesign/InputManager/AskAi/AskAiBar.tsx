import React from 'react';

import Button from 'design-system/Button';

import usePhaseChats from 'api/phase_chats/usePhaseChats';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import messages from './messages';
import { AskAi } from './useAskAi';

interface Props {
  phaseId: string;
  askAi: AskAi;
}

// The bottom right of Manage: the button that opens the chat, and the title
// of a minimised chat.
const AskAiBar = ({ phaseId, askAi }: Props) => {
  const { formatMessage } = useIntl();
  const { state, dispatch } = askAi;
  const { data: chats } = usePhaseChats(phaseId);
  const isMinimised = state.visibility === 'minimised';
  const title = chats?.data.find((chat) => chat.id === state.chatId)?.attributes
    .title;

  return (
    <div className={styles.bar}>
      {isMinimised && (
        <Button
          variant="quietSubtle"
          onPress={() => dispatch({ type: 'toggle' })}
        >
          {title ?? formatMessage(messages.newChat)}
        </Button>
      )}
      <Button
        variant="quiet"
        icon="sparkles-16"
        onPress={() => dispatch({ type: 'toggle' })}
      >
        {formatMessage(messages.askAi)}
      </Button>
    </div>
  );
};

export default AskAiBar;
