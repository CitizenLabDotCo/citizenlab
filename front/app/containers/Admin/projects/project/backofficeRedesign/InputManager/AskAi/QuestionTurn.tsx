import React from 'react';

import AiLoader from 'design-system/AiLoader';
import Icon from 'design-system/Icon';
import UnstyledButton from 'design-system/UnstyledButton';

import { IPhaseQuestionData, isPending } from 'api/phase_questions/types';

import { useIntl } from 'utils/cl-intl';

import AnswerActions from './AnswerActions';
import AnswerText from './AnswerText';
import styles from './AskAi.module.css';
import { citedIds, parseAnswer } from './citations';
import Disclaimer from './Disclaimer';
import messages from './messages';
import Sources from './Sources';
import StatusLine from './StatusLine';
import useNouns from './useNouns';

interface Props {
  phaseId: string;
  question: IPhaseQuestionData;
  // The last turn offers the questions AI suggests asking next.
  isLast: boolean;
  // Why nothing can be asked now; the suggested questions say it too.
  askDisabledReason: string | undefined;
  allCount: number | undefined;
  countLabel: (count: number) => string;
  inputTerm: string;
  // The cited input open beside the chat.
  openInputId: string | undefined;
  onOpenCitation: (
    inputIds: string[],
    inputId: string,
    quotes: Record<string, string>
  ) => void;
  onShowInputs: (inputIds: string[]) => void;
  onAsk: (question: string) => void;
  // Answers the question again, from the same inputs.
  onRetry: () => void;
  // Answers it again from the inputs its scope lists now.
  onUpdate: () => void;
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
  inputTerm,
  openInputId,
  onOpenCitation,
  onShowInputs,
  onAsk,
  onRetry,
  onUpdate,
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
    new_inputs_count,
    deleted_input_ids,
    quotes,
    files,
  } = question.attributes;
  const cited = answer ? citedIds(answer) : [];
  // A deleted input does not open, so moving between sources skips it.
  const openable = cited.filter((id) => !deleted_input_ids.includes(id));
  const openCitation = (inputId: string) =>
    onOpenCitation(openable, inputId, quotes);
  const deletedReason = formatMessage(messages.inputDeleted, { inputTerm });
  const { noun, nouns } = useNouns(inputTerm);
  // The first suggested follow-up, as the prototype offers one.
  const followUp = isLast ? follow_ups.at(0) : undefined;

  return (
    <div className={styles.turn}>
      <div className={styles.asked}>
        {(question.attributes.question || files.length > 0) && (
          <div className={styles.question}>
            {files.map((file) => (
              <span key={file.id} className={styles.sentFile}>
                {file.name}
              </span>
            ))}
            {question.attributes.question}
          </div>
        )}
        <p className={styles.contextNote}>
          {formatMessage(
            allCount !== undefined && inputs_count >= allCount
              ? messages.addedAllToContext
              : messages.addedToContext,
            { countLabel: countLabel(inputs_count) }
          )}
        </p>
      </div>
      <Disclaimer nouns={nouns} />
      {(isPending(status) || isRetrying) && (
        <AiLoader
          label={formatMessage(messages.answering, {
            countLabel: countLabel(inputs_count),
          })}
        />
      )}
      {status === 'failed' && !isRetrying && (
        <div className={styles.answerBlock}>
          <p className={styles.answer}>
            {formatMessage(messages.answerFailed)}
          </p>
          <StatusLine
            action={{
              label: formatMessage(messages.tryAgain),
              onPress: onRetry,
            }}
          />
        </div>
      )}
      {status === 'succeeded' && answer && !isRetrying && (
        <div className={styles.answerBlock}>
          <AnswerText
            parts={parseAnswer(answer)}
            quotes={quotes}
            citedIds={cited}
            deletedIds={deleted_input_ids}
            deletedReason={deletedReason}
            noun={noun}
            openInputId={openInputId}
            onOpenCitation={openCitation}
          />
          <Sources
            citedIds={cited}
            deletedIds={deleted_input_ids}
            deletedReason={deletedReason}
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
          <div className={styles.meta}>
            <AnswerActions
              phaseId={phaseId}
              question={question}
              answer={answer}
              allCount={allCount}
              countLabel={countLabel}
              nouns={nouns}
              onRetry={onRetry}
            />
          </div>
          {followUp && (
            <UnstyledButton
              className={styles.followUp}
              disabledReason={askDisabledReason}
              onPress={() => onAsk(followUp)}
            >
              <Icon name="sparkle-16" />
              {followUp}
            </UnstyledButton>
          )}
          {!!new_inputs_count && (
            <StatusLine
              message={formatMessage(messages.newSinceAnswer, {
                inputTerm,
                count: new_inputs_count,
              })}
              action={{
                label: formatMessage(messages.updateAnswer),
                onPress: onUpdate,
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default QuestionTurn;
