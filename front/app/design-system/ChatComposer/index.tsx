import React, { FormEvent, KeyboardEvent, ReactNode, useId } from 'react';

import {
  TextArea as AriaTextArea,
  TextField as AriaTextField,
} from 'react-aria-components';

import ComposerNote from '../ComposerNote';
import IconButton from '../IconButton';
import LockedLine from '../LockedLine';
import useFitToContent from '../TextArea/useFitToContent';

import styles from './ChatComposer.module.css';
import '../tokens.css';

type Props = {
  // Names the text box: a chat box has no visible label.
  'aria-label': string;
  value: string;
  onChange: (value: string) => void;
  // Called with the text, trimmed, when it is not empty.
  onSend: (text: string) => void;
  sendLabel: string;
  placeholder?: string;
  // Above the text, such as a chip that says what the message is about.
  header?: ReactNode;
  // While the last message is answered. The reason says when sending works again.
  isPending?: boolean;
  pendingReason?: string;
  // Under the box while nothing can be sent: how to make sending possible.
  note?: string;
  // The plan does not include sending: this line replaces the text and buttons.
  lockedMessage?: string;
};

// The box a message to AI is written in. Enter sends; Shift+Enter starts a new line.
const ChatComposer = ({
  'aria-label': ariaLabel,
  value,
  onChange,
  onSend,
  sendLabel,
  placeholder,
  header,
  isPending = false,
  pendingReason,
  note,
  lockedMessage,
}: Props) => {
  const { fit, setRef } = useFitToContent(value);
  const noteId = useId();
  const text = value.trim();
  const blockedReason = (isPending && pendingReason) || note;
  const canSend = !!text && !isPending && !note;

  const send = () => {
    if (canSend) onSend(text);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key !== 'Enter' ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    ) {
      return;
    }
    event.preventDefault();
    send();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    send();
  };

  if (lockedMessage) {
    return (
      <div className={styles.box}>
        <LockedLine>{lockedMessage}</LockedLine>
      </div>
    );
  }

  return (
    <form className={styles.composer} onSubmit={handleSubmit}>
      <AriaTextField
        aria-label={ariaLabel}
        aria-describedby={note ? noteId : undefined}
        className={styles.box}
        value={value}
        onChange={(next) => {
          fit();
          onChange(next);
        }}
      >
        {header && <div className={styles.header}>{header}</div>}
        <AriaTextArea
          ref={setRef}
          rows={1}
          className={styles.text}
          placeholder={placeholder}
          onKeyDown={handleKeyDown}
        />
        <div className={styles.footer}>
          <IconButton
            variant="ai"
            icon="arrow-up-16"
            aria-label={sendLabel}
            isDisabled={!canSend}
            disabledReason={blockedReason || undefined}
            onPress={send}
          />
        </div>
      </AriaTextField>
      {note && <ComposerNote id={noteId}>{note}</ComposerNote>}
    </form>
  );
};

export default ChatComposer;
