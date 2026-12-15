import React, { ReactElement, useState } from 'react';

import { MenuTrigger } from 'react-aria-components';

import Icon from '../Icon';
import Tooltip from '../Tooltip';
import UnstyledButton from '../UnstyledButton';

import styles from './AskAiGroup.module.css';
import '../tokens.css';

type Props = {
  // "Ask AI".
  label: string;
  // Opens the chat, or minimises it while it is open.
  onPress: () => void;
  // The chat is open: the group stays expanded.
  isOpen?: boolean;
  newChatLabel: string;
  onNewChat: () => void;
  // The clock, which opens the user's earlier chats: a design-system Menu.
  // Left out when there are none.
  chats?: { label: string; menu: ReactElement };
  // Why the chat can't open, and how to make it possible. The group shows no
  // + or clock and never reacts to hover.
  disabledReason?: string;
  // The plan lacks AI: a lock instead of the star.
  isLocked?: boolean;
};

// The assistant's entry in the bottom strip: Ask AI, then New chat and Your
// chats, which slide out on hover or keyboard focus and stay while the chat
// or its menu is open.
const AskAiGroup = ({
  label,
  onPress,
  isOpen = false,
  newChatLabel,
  onNewChat,
  chats,
  disabledReason,
  isLocked = false,
}: Props) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  if (disabledReason) {
    return (
      <div
        className={styles.group}
        data-disabled
        data-locked={isLocked || undefined}
      >
        <UnstyledButton className={styles.ask} disabledReason={disabledReason}>
          <Icon
            name={isLocked ? 'lock-16' : 'sparkle-16'}
            className={styles.star}
          />
          {label}
        </UnstyledButton>
      </div>
    );
  }

  return (
    <div className={styles.group} data-open={isOpen || isMenuOpen || undefined}>
      <UnstyledButton
        className={styles.ask}
        onPress={onPress}
        aria-expanded={isOpen}
      >
        <Icon name="sparkle-16" className={styles.star} />
        {label}
      </UnstyledButton>
      <span className={styles.more}>
        <Tooltip content={newChatLabel}>
          <UnstyledButton
            className={styles.icon}
            onPress={onNewChat}
            aria-label={newChatLabel}
          >
            <Icon name="plus-16" />
          </UnstyledButton>
        </Tooltip>
        {chats && (
          <MenuTrigger isOpen={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <Tooltip content={chats.label}>
              <UnstyledButton className={styles.icon} aria-label={chats.label}>
                <Icon name="history-16" />
              </UnstyledButton>
            </Tooltip>
            {chats.menu}
          </MenuTrigger>
        )}
      </span>
    </div>
  );
};

export default AskAiGroup;
