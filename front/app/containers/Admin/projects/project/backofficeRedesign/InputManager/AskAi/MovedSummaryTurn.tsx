import React from 'react';

import { IMovedSummary } from 'api/phase_chats/types';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import messages from './messages';
import MovedAnswer from './MovedAnswer';

interface Props {
  summary: IMovedSummary;
  countLabel: (count: number) => string;
  inputTerm: string;
  openInputId: string | undefined;
  onOpenCitation: (inputIds: string[], inputId: string) => void;
  onShowInputs: (inputIds: string[]) => void;
}

// A summary made in AI analysis, under the word Summary.
const MovedSummaryTurn = ({
  summary,
  countLabel,
  inputTerm,
  openInputId,
  onOpenCitation,
  onShowInputs,
}: Props) => {
  const { formatMessage, formatDate } = useIntl();
  const madeAt = summary.generated_at ?? summary.created_at;

  return (
    <div className={styles.turn}>
      <div className={styles.summaryHeading}>
        <h3 className={styles.answerHeading}>
          {formatMessage(messages.movedSummary)}
        </h3>
        <p className={styles.contextNote}>
          {formatDate(Date.parse(madeAt), {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </p>
      </div>
      {summary.summary ? (
        <MovedAnswer
          answer={summary.summary}
          inputsCount={summary.inputs_count}
          madeAt={madeAt}
          deletedIds={[]}
          countLabel={countLabel}
          inputTerm={inputTerm}
          openInputId={openInputId}
          onOpenCitation={onOpenCitation}
          onShowInputs={onShowInputs}
        />
      ) : (
        <p className={styles.answer}>{formatMessage(messages.movedSummaryFailed)}</p>
      )}
    </div>
  );
};

export default MovedSummaryTurn;
