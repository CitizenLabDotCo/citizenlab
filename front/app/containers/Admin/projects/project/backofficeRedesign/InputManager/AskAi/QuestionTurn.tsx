import React from 'react';

import AiLoader from 'design-system/AiLoader';
import Icon from 'design-system/Icon';
import InlineStatus from 'design-system/InlineStatus';
import UnstyledButton from 'design-system/UnstyledButton';

import { IPhaseQuestionData, isPending } from 'api/phase_questions/types';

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
  // Why nothing can be asked now; the suggested questions say it too.
  askDisabledReason: string | undefined;
  allCount: number | undefined;
  countLabel: (count: number) => string;
  onOpenCitation: (inputIds: string[], inputId: string) => void;
  onShowInputs: (inputIds: string[]) => void;
  onAsk: (question: string) => void;
  // Answers the question again, from the same inputs.
  onRetry: () => void;
  isRetrying: boolean;
}

// A question and its answer, or the assistant at work on it.
const QuestionTurn = ({
  phaseId,
  question,
  isLast,
  askDisabledReason,
  allCount,
  countLabel,
  onOpenCitation,
  onShowInputs,
  onAsk,
  onRetry,
  isRetrying,
}: Props) => {
  const { formatMessage } = useIntl();
  const {
    status,
    answer,
    inputs_count,
    looked_for,
    matched_count,
    follow_ups,
  } = question.attributes;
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
      {(isPending(status) || isRetrying) && (
        <AiLoader
          label={formatMessage(messages.answering, {
            countLabel: countLabel(inputs_count),
          })}
        />
      )}
      {status === 'failed' && !isRetrying && (
        <InlineStatus
          message={formatMessage(messages.answerFailed)}
          action={{ label: formatMessage(messages.tryAgain), onPress: onRetry }}
        />
      )}
      {status === 'succeeded' && answer && !isRetrying && (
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
              question={question}
              answer={answer}
              allCount={allCount}
              countLabel={countLabel}
              onRetry={onRetry}
            />
          </div>
          {isLast &&
            follow_ups.map((followUp) => (
              <UnstyledButton
                key={followUp}
                className={styles.followUp}
                disabledReason={askDisabledReason}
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
