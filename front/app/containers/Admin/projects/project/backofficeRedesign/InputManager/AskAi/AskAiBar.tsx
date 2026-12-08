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
  // Without questions in the plan there are no chats to show.
  canAsk: boolean;
  // Why the chat can't open, and how to make it possible.
  disabledReason?: string;
  // The plan lacks AI analysis: a lock instead of the star.
  isLocked?: boolean;
}

// The bottom right of Manage: the button that opens the chat, and the title
// of a minimised chat.
const AskAiBar = ({
  phaseId,
  askAi,
  canAsk,
  disabledReason,
  isLocked = false,
}: Props) => {
  const { formatMessage } = useIntl();
  const { state, dispatch } = askAi;
  const { data: chats } = usePhaseChats(phaseId, { enabled: canAsk });
  const isMinimised = state.visibility === 'minimised';
  const title = chats?.data.find((chat) => chat.id === state.chatId)?.attributes
    .title;

  return (
    <div className={styles.bar}>
      {isMinimised && !disabledReason && (
        <Button
          variant="quietSubtle"
          onPress={() => dispatch({ type: 'toggle' })}
        >
          {title ?? formatMessage(messages.newChat)}
        </Button>
      )}
      <Button
        variant="aiQuiet"
        icon={isLocked ? 'lock-16' : 'sparkles-16'}
        disabledReason={disabledReason}
        onPress={() => dispatch({ type: 'toggle' })}
      >
        {formatMessage(messages.askAi)}
      </Button>
    </div>
  );
};

export default AskAiBar;
