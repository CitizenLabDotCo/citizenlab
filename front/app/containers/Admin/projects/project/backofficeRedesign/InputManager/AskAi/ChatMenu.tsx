import React from 'react';

import Button from 'design-system/Button';
import Menu, { MenuItem, MenuSeparator, MenuTrigger } from 'design-system/Menu';

import usePhaseChats from 'api/phase_chats/usePhaseChats';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';
import { timeAgo } from 'utils/dateUtils';

import messages from './messages';

const NEW_CHAT = 'new';
// A chat is named after its first question, cut short to fit the header.
const TITLE_LENGTH = 32;

const shortTitle = (title: string) =>
  title.length > TITLE_LENGTH
    ? `${title.slice(0, TITLE_LENGTH).trimEnd()}…`
    : title;

interface Props {
  phaseId: string;
  // Without questions in the plan there are no chats to list.
  canAsk: boolean;
  chatId: string | undefined;
  onOpenChat: (chatId: string | undefined) => void;
}

// The chat's title, which opens the user's other chats about the phase.
const ChatMenu = ({ phaseId, canAsk, chatId, onOpenChat }: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const { data: chats } = usePhaseChats(phaseId, { enabled: canAsk });
  const chat = chats?.data.find((item) => item.id === chatId);
  const title = chat?.attributes.title;

  return (
    <MenuTrigger>
      <Button variant="quiet" hasMenu>
        {title ? shortTitle(title) : formatMessage(messages.newChat)}
      </Button>
      <Menu
        aria-label={formatMessage(messages.yourChats)}
        selectionMode="single"
        selectedKeys={new Set(chatId ? [chatId] : [])}
        onAction={(key) =>
          onOpenChat(key === NEW_CHAT ? undefined : String(key))
        }
      >
        <MenuItem id={NEW_CHAT} icon="plus-16">
          {formatMessage(messages.newChat)}
        </MenuItem>
        {chats && chats.data.length > 0 && <MenuSeparator />}
        {chats?.data.map((item) => (
          <MenuItem
            key={item.id}
            id={item.id}
            count={timeAgo(Date.parse(item.attributes.updated_at), locale)}
          >
            {item.attributes.title
              ? shortTitle(item.attributes.title)
              : formatMessage(messages.newChat)}
          </MenuItem>
        ))}
      </Menu>
    </MenuTrigger>
  );
};

export default ChatMenu;
