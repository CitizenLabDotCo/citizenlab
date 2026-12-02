import React, { ReactNode } from 'react';

import Button from 'design-system/Button';
import IconButton from 'design-system/IconButton';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import { OpenCitation } from './askAiState';
import messages from './messages';

interface Props {
  citation: OpenCitation;
  // In the expanded chat the input opens next to the answer, so the pane
  // closes instead of going back to it.
  isBesideChat: boolean;
  renderInput: (inputId: string) => ReactNode;
  onMove: (step: 1 | -1) => void;
  onClose: () => void;
  onManage: (inputId: string) => void;
}

// An input an answer cites, opened from the chat, with the other cited inputs
// a step away.
const CitedInputPane = ({
  citation,
  isBesideChat,
  renderInput,
  onMove,
  onClose,
  onManage,
}: Props) => {
  const { formatMessage } = useIntl();
  const { inputIds, index } = citation;
  const inputId = inputIds[index];

  return (
    <section
      className={isBesideChat ? styles.paneBeside : styles.pane}
      aria-label={formatMessage(messages.citedPosition, {
        position: index + 1,
        count: inputIds.length,
      })}
    >
      <div className={styles.paneHeader}>
        {!isBesideChat && (
          <Button
            variant="quiet"
            size={28}
            icon="chevron-left-16"
            onPress={onClose}
          >
            {formatMessage(messages.backToAnswer)}
          </Button>
        )}
        <span className={styles.panePosition}>
          {formatMessage(messages.citedPosition, {
            position: index + 1,
            count: inputIds.length,
          })}
        </span>
        <IconButton
          icon="chevron-left-16"
          aria-label={formatMessage(messages.previousInput)}
          isDisabled={index === 0}
          onPress={() => onMove(-1)}
        />
        <IconButton
          icon="chevron-right-16"
          aria-label={formatMessage(messages.nextInput)}
          isDisabled={index === inputIds.length - 1}
          onPress={() => onMove(1)}
        />
        {isBesideChat && (
          <IconButton
            icon="x-16"
            aria-label={formatMessage(messages.closeInput)}
            onPress={onClose}
          />
        )}
      </div>
      <div className={styles.paneBody}>
        <div className={styles.paneCard}>{renderInput(inputId)}</div>
      </div>
      <div className={styles.paneFooter}>
        <Button variant="quiet" size={28} onPress={() => onManage(inputId)}>
          {formatMessage(messages.manageInput)}
        </Button>
      </div>
    </section>
  );
};

export default CitedInputPane;
