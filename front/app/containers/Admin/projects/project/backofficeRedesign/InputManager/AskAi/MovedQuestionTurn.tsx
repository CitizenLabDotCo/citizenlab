import React from 'react';

import { IPhaseQuestionData } from 'api/phase_questions/types';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import messages from './messages';
import MovedAnswer from './MovedAnswer';

interface Props {
  question: IPhaseQuestionData;
  countLabel: (count: number) => string;
  inputTerm: string;
  openInputId: string | undefined;
  onOpenCitation: (inputIds: string[], inputId: string) => void;
  onShowInputs: (inputIds: string[]) => void;
}

// A question asked in AI analysis, with the answer it got there.
const MovedQuestionTurn = ({
  question,
  countLabel,
  inputTerm,
  openInputId,
  onOpenCitation,
  onShowInputs,
}: Props) => {
  const { formatMessage } = useIntl();
  const {
    question: asked,
    answer,
    inputs_count,
    created_at,
    generated_at,
    deleted_input_ids,
  } = question.attributes;

  return (
    <div className={styles.turn}>
      <div className={styles.asked}>
        <div className={styles.question}>{asked}</div>
      </div>
      {answer ? (
        <MovedAnswer
          answer={answer}
          inputsCount={inputs_count}
          madeAt={generated_at ?? created_at}
          deletedIds={deleted_input_ids}
          countLabel={countLabel}
          inputTerm={inputTerm}
          openInputId={openInputId}
          onOpenCitation={onOpenCitation}
          onShowInputs={onShowInputs}
        />
      ) : (
        <p className={styles.answer}>{formatMessage(messages.answerFailed)}</p>
      )}
    </div>
  );
};

export default MovedQuestionTurn;
