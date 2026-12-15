import React, { useState } from 'react';

import AlertDialog from 'design-system/AlertDialog';
import Icon from 'design-system/Icon';
import IconButton from 'design-system/IconButton';
import Menu, { MenuItem, MenuTrigger } from 'design-system/Menu';
import RenameField from 'design-system/RenameField';

import { IPhaseChatData } from 'api/phase_chats/types';
import useDeleteChat from 'api/phase_chats/useDeleteChat';
import useRenameChat from 'api/phase_chats/useRenameChat';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import messages from './messages';
import { AskAi } from './useAskAi';

// The longest name the server keeps.
const NAME_LENGTH = 80;

interface Props {
  askAi: AskAi;
  // The chat on screen; undefined while it has no question.
  chat: IPhaseChatData | undefined;
  // The name of a new chat whose first question failed: the question.
  unsavedName?: string;
}

// The panel header: the chat's name with its options, then the panel's
// minimise, full size and close.
const ChatHeader = ({ askAi, chat, unsavedName }: Props) => {
  const { formatMessage } = useIntl();
  const { state, dispatch } = askAi;
  const [isRenaming, setIsRenaming] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const { mutate: renameChat } = useRenameChat();
  const { mutate: deleteChat, isPending: isDeleting } = useDeleteChat();
  const { isExpanded } = state;

  // Confirmed first, then deleted for good; the panel then shows a new chat.
  const remove = (deleted: IPhaseChatData) =>
    deleteChat(deleted.id, {
      onSuccess: () => {
        setIsConfirmingDelete(false);
        dispatch({ type: 'deleted', chatId: deleted.id });
      },
    });

  return (
    <div className={styles.header}>
      <Icon name="sparkle-16" className={styles.star} />
      {chat && isRenaming ? (
        <RenameField
          aria-label={formatMessage(messages.chatName)}
          defaultValue={chat.attributes.name}
          maxLength={NAME_LENGTH}
          onSave={(name) => {
            renameChat({ id: chat.id, name });
            setIsRenaming(false);
          }}
          onCancel={() => setIsRenaming(false)}
        />
      ) : (
        <h2 className={styles.chatName}>
          {chat?.attributes.name ??
            unsavedName ??
            formatMessage(messages.newChat)}
        </h2>
      )}
      {chat && !isRenaming && (
        <MenuTrigger>
          <IconButton
            icon="more-horizontal-16"
            tone="strong"
            aria-label={formatMessage(messages.chatOptions)}
          />
          <Menu aria-label={formatMessage(messages.chatOptions)}>
            <MenuItem icon="pencil-16" onAction={() => setIsRenaming(true)}>
              {formatMessage(messages.renameChat)}
            </MenuItem>
            <MenuItem
              icon="trash-2-16"
              variant="danger"
              onAction={() => setIsConfirmingDelete(true)}
            >
              {formatMessage(messages.deleteChat)}
            </MenuItem>
          </Menu>
        </MenuTrigger>
      )}
      {chat && (
        <AlertDialog
          isOpen={isConfirmingDelete}
          onOpenChange={setIsConfirmingDelete}
          isPending={isDeleting}
          title={formatMessage(messages.deleteChat)}
          confirmLabel={formatMessage(messages.deleteChat)}
          onConfirm={() => remove(chat)}
        >
          {formatMessage(messages.deleteChatExplanation, {
            name: chat.attributes.name,
          })}
        </AlertDialog>
      )}
      <span className={styles.spacer} />
      <IconButton
        icon="minus-16"
        tone="strong"
        aria-label={formatMessage(messages.minimise)}
        onPress={() => dispatch({ type: 'minimise' })}
      />
      <IconButton
        icon={isExpanded ? 'minimize-2-16' : 'maximize-2-16'}
        tone="strong"
        aria-label={formatMessage(
          isExpanded ? messages.exitExpand : messages.expand
        )}
        onPress={() => dispatch({ type: 'toggleExpanded' })}
      />
      <IconButton
        icon="x-16"
        tone="strong"
        aria-label={formatMessage(messages.closeChat)}
        onPress={() => dispatch({ type: 'close' })}
      />
    </div>
  );
};

export default ChatHeader;
