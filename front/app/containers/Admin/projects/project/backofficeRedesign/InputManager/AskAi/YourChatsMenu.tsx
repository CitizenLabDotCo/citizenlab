import React from 'react';

import Menu, { MenuItem, MenuSeparator } from 'design-system/Menu';

import { IPhaseChatData } from 'api/phase_chats/types';

import useLocale from 'hooks/useLocale';
import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';
import { timeAgo } from 'utils/dateUtils';

import messages from './messages';

interface Props {
  projectId: string;
  phaseId: string;
  // The user's chats in this phase, then in other places, the latest first.
  chats: IPhaseChatData[];
  currentChatId: string | undefined;
  onOpen: (chat: IPhaseChatData) => void;
}

// The user's earlier chats: this phase first, then the other phases they manage.
const YourChatsMenu = ({
  projectId,
  phaseId,
  chats,
  currentChatId,
  onOpen,
}: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const localize = useLocalize();
  const here = chats.filter(
    (chat) => chat.relationships.phase.data.id === phaseId
  );
  const elsewhere = chats.filter((chat) => !here.includes(chat));

  const item = (chat: IPhaseChatData) => {
    const { name, updated_at, phase_title_multiloc, project_title_multiloc } =
      chat.attributes;
    const phase = localize(phase_title_multiloc);
    const isSameProject = chat.relationships.project.data.id === projectId;

    return (
      <MenuItem
        key={chat.id}
        id={chat.id}
        description={
          isSameProject
            ? phase
            : formatMessage(messages.chatPlace, {
                project: localize(project_title_multiloc),
                phase,
              })
        }
        count={timeAgo(Date.parse(updated_at), locale)}
        onAction={() => onOpen(chat)}
      >
        {name}
      </MenuItem>
    );
  };

  return (
    <Menu
      aria-label={formatMessage(messages.yourChats)}
      width={360}
      selectionMode="single"
      selectedKeys={new Set(currentChatId ? [currentChatId] : [])}
    >
      {here.map(item)}
      {here.length > 0 && elsewhere.length > 0 && <MenuSeparator />}
      {elsewhere.map(item)}
    </Menu>
  );
};

export default YourChatsMenu;
