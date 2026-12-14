import React from 'react';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import Disclaimer from './Disclaimer';
import messages from './messages';
import StatusLine from './StatusLine';

interface Props {
  // The question a failed request asked; none when an answer failed to be
  // made again, as its question already shows above.
  question: string | undefined;
  // What the question would have read, once checked.
  contextNote: string | undefined;
  nouns: string;
  isConnectionLost: boolean;
  onRetry: () => void;
}

// A question AI could not answer: the question as sent, then why there is no
// answer, with Try again.
const FailedTurn = ({
  question,
  contextNote,
  nouns,
  isConnectionLost,
  onRetry,
}: Props) => {
  const { formatMessage } = useIntl();

  return (
    <div className={styles.turn}>
      {question && (
        <>
          <div className={styles.asked}>
            <div className={styles.question}>{question}</div>
            {contextNote && <p className={styles.contextNote}>{contextNote}</p>}
          </div>
          <Disclaimer nouns={nouns} />
        </>
      )}
      <div className={styles.answerBlock}>
        <p className={styles.answer}>
          {formatMessage(
            isConnectionLost ? messages.connectionLost : messages.answerFailed
          )}
        </p>
        <StatusLine
          action={{
            label: formatMessage(messages.tryAgain),
            onPress: onRetry,
          }}
        />
      </div>
    </div>
  );
};

export default FailedTurn;
