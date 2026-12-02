import React from 'react';

import Icon from 'design-system/Icon';
import { SpinnerGraphic } from 'design-system/Spinner';
import UnstyledButton from 'design-system/UnstyledButton';

import { IPhaseQuestionData, isPending } from 'api/phase_questions/types';
import usePhaseQuestion from 'api/phase_questions/usePhaseQuestion';

import { useIntl } from 'utils/cl-intl';

import AnswerActions from './AnswerActions';
import AnswerText from './AnswerText';
import styles from './AskAi.module.css';
import { citedIds, parseAnswer } from './citations';
import messages from './messages';
import Sources from './Sources';

interface Props {
  phaseId: string;
  question: IPhaseQuestionData;
  // The last turn offers the questions AI suggests asking next.
  isLast: boolean;
  isAsking: boolean;
  countLabel: (count: number) => string;
  onOpenCitation: (inputIds: string[], inputId: string) => void;
  onShowInputs: (inputIds: string[]) => void;
  onAsk: (question: string) => void;
}

// A question and its answer. A question still waiting is polled here.
const QuestionTurn = ({
  phaseId,
  question,
  isLast,
  isAsking,
  countLabel,
  onOpenCitation,
  onShowInputs,
  onAsk,
}: Props) => {
  const { formatMessage } = useIntl();
  const { data: polled } = usePhaseQuestion(
    { phaseId, id: question.id },
    { enabled: isPending(question.attributes.status) }
  );
  const current = polled?.data ?? question;
  const {
    status,
    answer,
    inputs_count,
    looked_for,
    matched_count,
    follow_ups,
  } = current.attributes;
  const cited = answer ? citedIds(answer) : [];
  const openCitation = (inputId: string) => onOpenCitation(cited, inputId);

  return (
    <div className={styles.turn}>
      <div className={styles.asked}>
        <p className={styles.question}>{question.attributes.question}</p>
        <p className={styles.contextNote}>
          {formatMessage(messages.addedToContext, {
            countLabel: countLabel(inputs_count),
          })}
        </p>
      </div>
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
        <div className={styles.answerBlock}>
          <AnswerText
            parts={parseAnswer(answer)}
            citedIds={cited}
            onOpenCitation={openCitation}
          />
          <div className={styles.answerFooter}>
            <Sources
              citedIds={cited}
              onOpenCitation={openCitation}
              onShowInputs={onShowInputs}
            />
            {looked_for && matched_count !== null && (
              <p className={styles.found}>
                {formatMessage(messages.lookedFor, {
                  lookedFor: looked_for,
                  matched: matched_count,
                  countLabel: countLabel(inputs_count),
                })}
              </p>
            )}
            <AnswerActions
              phaseId={phaseId}
              question={current}
              answer={answer}
              countLabel={countLabel}
            />
          </div>
          {isLast &&
            follow_ups.map((followUp) => (
              <UnstyledButton
                key={followUp}
                className={styles.followUp}
                isDisabled={isAsking}
                onPress={() => onAsk(followUp)}
              >
                <Icon name="sparkles-16" />
                {followUp}
              </UnstyledButton>
            ))}
        </div>
      )}
    </div>
  );
};

export default QuestionTurn;
