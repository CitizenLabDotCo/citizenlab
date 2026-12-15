import React from 'react';

import Button from 'design-system/Button';

import { IPhaseChatData } from 'api/phase_chats/types';
import { IPhaseQuestionData } from 'api/phase_questions/types';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import messages from './messages';
import MovedQuestionTurn from './MovedQuestionTurn';
import MovedSummaryTurn from './MovedSummaryTurn';

interface Props {
  chat: IPhaseChatData;
  // A moved question's chat holds that question; a moved summary's none.
  turns: IPhaseQuestionData[];
  countLabel: (count: number) => string;
  inputTerm: string;
  openInputId: string | undefined;
  onOpenCitation: (inputIds: string[], inputId: string) => void;
  onShowInputs: (inputIds: string[]) => void;
  onNewChat: () => void;
}

// A question or summary made in AI analysis, kept as a chat to read. Instead
// of the message box, it says so and offers a new chat.
const MovedChat = ({
  chat,
  turns,
  countLabel,
  inputTerm,
  openInputId,
  onOpenCitation,
  onShowInputs,
  onNewChat,
}: Props) => {
  const { formatMessage } = useIntl();
  const summary = chat.attributes.moved_summary;

  return (
    <div className={styles.chat}>
      <div className={styles.body}>
        <div className={styles.thread}>
          {summary ? (
            <MovedSummaryTurn
              summary={summary}
              countLabel={countLabel}
              inputTerm={inputTerm}
              openInputId={openInputId}
              onOpenCitation={onOpenCitation}
              onShowInputs={onShowInputs}
            />
          ) : (
            turns.map((question) => (
              <MovedQuestionTurn
                key={question.id}
                question={question}
                countLabel={countLabel}
                inputTerm={inputTerm}
                openInputId={openInputId}
                onOpenCitation={onOpenCitation}
                onShowInputs={onShowInputs}
              />
            ))
          )}
        </div>
      </div>
      <div className={styles.composer}>
        <div className={`${styles.composerWidth} ${styles.readOnly}`}>
          <p className={styles.readOnlyNote}>
            {formatMessage(messages.movedReadOnly)}
          </p>
          <Button
            variant="secondary"
            size={28}
            icon="plus-16"
            onPress={onNewChat}
          >
            {formatMessage(messages.startNewChat)}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default MovedChat;
