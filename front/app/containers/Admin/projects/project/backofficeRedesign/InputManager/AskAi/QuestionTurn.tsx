import React from 'react';

import Button from 'design-system/Button';
import { SpinnerGraphic } from 'design-system/Spinner';

import { IPhaseQuestionData, isPending } from 'api/phase_questions/types';
import usePhaseQuestion from 'api/phase_questions/usePhaseQuestion';

import { useIntl } from 'utils/cl-intl';

import AnswerText from './AnswerText';
import styles from './AskAi.module.css';
import { citedIds, parseAnswer } from './citations';
import messages from './messages';

interface Props {
  phaseId: string;
  question: IPhaseQuestionData;
  countLabel: (count: number) => string;
  onOpenInput: (inputId: string) => void;
  onShowInputs: (inputIds: string[]) => void;
}

// A question and its answer. A question still waiting is polled here.
const QuestionTurn = ({
  phaseId,
  question,
  countLabel,
  onOpenInput,
  onShowInputs,
}: Props) => {
  const { formatMessage } = useIntl();
  const { data: polled } = usePhaseQuestion(
    { phaseId, id: question.id },
    { enabled: isPending(question.attributes.status) }
  );
  const { status, answer, inputs_count, capped } = (polled?.data ?? question)
    .attributes;
  const cited = answer ? citedIds(answer) : [];

  return (
    <div className={styles.turn}>
      <p className={styles.question}>{question.attributes.question}</p>
      {isPending(status) && (
        <p className={styles.status} role="status">
          <SpinnerGraphic />
          {formatMessage(messages.thinking)}
        </p>
      )}
      {status === 'failed' && (
        <p className={styles.error} role="alert">
          {formatMessage(messages.failed)}
        </p>
      )}
      {status === 'succeeded' && answer && (
        <>
          <AnswerText
            parts={parseAnswer(answer)}
            citedIds={cited}
            onOpenInput={onOpenInput}
          />
          <div className={styles.answerFooter}>
            <p className={styles.note}>
              {formatMessage(
                capped ? messages.basedOnCapped : messages.basedOn,
                {
                  countLabel: countLabel(inputs_count),
                }
              )}
            </p>
            {cited.length > 0 && (
              <Button
                variant="quiet"
                size={28}
                icon="eye-16"
                onPress={() => onShowInputs(cited)}
              >
                {formatMessage(messages.showThese, { count: cited.length })}
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default QuestionTurn;
