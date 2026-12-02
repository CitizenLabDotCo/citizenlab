import React, { FormEvent, KeyboardEvent, ReactNode } from 'react';

import {
  TextArea as AriaTextArea,
  TextField as AriaTextField,
} from 'react-aria-components';

import { FieldHelp } from '../Field';
import IconButton from '../IconButton';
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
  isPending?: boolean;
  isInvalid?: boolean;
  errorMessage?: ReactNode;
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
  isInvalid,
  errorMessage,
}: Props) => {
  const { fit, setRef } = useFitToContent(value);
  const text = value.trim();

  const send = () => {
    if (text && !isPending) onSend(text);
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

  return (
    <form className={styles.composer} onSubmit={handleSubmit}>
      <AriaTextField
        aria-label={ariaLabel}
        className={styles.box}
        value={value}
        onChange={(next) => {
          fit();
          onChange(next);
        }}
        isInvalid={isInvalid}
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
            variant="bordered"
            icon="arrow-up-16"
            aria-label={sendLabel}
            isDisabled={!text || isPending}
            onPress={send}
          />
        </div>
        <FieldHelp errorMessage={errorMessage} />
      </AriaTextField>
    </form>
  );
};

export default ChatComposer;
