import React from 'react';

import AnswerMeta from 'design-system/AnswerMeta';
import IconButton from 'design-system/IconButton';

import {
  IPhaseQuestionData,
  PhaseQuestionFeedback,
} from 'api/phase_questions/types';
import useUpdatePhaseQuestionFeedback from 'api/phase_questions/useUpdatePhaseQuestionFeedback';

import { useIntl } from 'utils/cl-intl';

import CopyAnswerButton from './CopyAnswerButton';
import messages from './messages';
import useAnswerTime from './useAnswerTime';

// Matches the backend: AI reads at most this many inputs, the most recent ones.
const MAX_INPUTS = 500;

interface Props {
  phaseId: string;
  question: IPhaseQuestionData;
  answer: string;
  // The inputs of the phase now, to say which part of them the answer read.
  allCount: number | undefined;
  countLabel: (count: number) => string;
  // The input term, plural and in lower case.
  nouns: string;
  onRetry: () => void;
}

// What AI read and when, and what a manager can do with an answer.
const AnswerActions = ({
  phaseId,
  question,
  answer,
  allCount,
  countLabel,
  nouns,
  onRetry,
}: Props) => {
  const { formatMessage } = useIntl();
  const updateFeedback = useUpdatePhaseQuestionFeedback();
  const { inputs_count, feedback, created_at, generated_at, files } =
    question.attributes;
  const { time, fullTime } = useAnswerTime(generated_at ?? created_at);

  // Pressing the chosen thumb again takes it back.
  const rate = (value: PhaseQuestionFeedback) =>
    updateFeedback.mutate({
      phaseId,
      id: question.id,
      feedback: feedback === value ? null : value,
    });

  const fileCount = files.length;
  // Inputs that came in later count too: the answer did not read them.
  const read =
    allCount === undefined || inputs_count >= allCount
      ? formatMessage(
          fileCount ? messages.readAllWithFiles : messages.readAll,
          { countLabel: countLabel(inputs_count), files: fileCount }
        )
      : formatMessage(
          fileCount ? messages.readSomeWithFiles : messages.readSome,
          {
            count: inputs_count,
            countLabel: countLabel(allCount),
            files: fileCount,
          }
        );

  return (
    <AnswerMeta
      read={read}
      readTooltip={formatMessage(messages.readLimit, {
        countLabel: countLabel(MAX_INPUTS),
      })}
      time={time}
      timeTooltip={fullTime}
    >
      <CopyAnswerButton answer={answer} />
      <IconButton
        icon="rotate-ccw-16"
        aria-label={formatMessage(messages.retry2, { nouns })}
        onPress={onRetry}
      />
      <IconButton
        icon="thumbs-up-16"
        aria-label={formatMessage(messages.goodAnswer)}
        isSelected={feedback === 'up'}
        onPress={() => rate('up')}
      />
      <IconButton
        icon="thumbs-down-16"
        aria-label={formatMessage(messages.badAnswer)}
        isSelected={feedback === 'down'}
        onPress={() => rate('down')}
      />
    </AnswerMeta>
  );
};

export default AnswerActions;
