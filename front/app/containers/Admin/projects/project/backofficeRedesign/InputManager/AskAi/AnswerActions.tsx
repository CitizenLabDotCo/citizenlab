import React, { useEffect, useRef, useState } from 'react';

import IconButton from 'design-system/IconButton';
import Tooltip, { TooltipTarget } from 'design-system/Tooltip';

import {
  IPhaseQuestionData,
  PhaseQuestionFeedback,
} from 'api/phase_questions/types';
import useUpdatePhaseQuestionFeedback from 'api/phase_questions/useUpdatePhaseQuestionFeedback';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import { plainAnswer } from './citations';
import messages from './messages';

// How long the copy button says it copied.
const COPIED_FOR = 2000;
// Matches the backend: AI reads at most this many inputs, the most recent ones.
const MAX_INPUTS = 500;

interface Props {
  phaseId: string;
  question: IPhaseQuestionData;
  answer: string;
  countLabel: (count: number) => string;
}

// What AI read, and what a manager can do with an answer.
const AnswerActions = ({ phaseId, question, answer, countLabel }: Props) => {
  const { formatMessage } = useIntl();
  const updateFeedback = useUpdatePhaseQuestionFeedback();
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<number>();
  const { inputs_count, capped, feedback } = question.attributes;

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  const copy = async () => {
    await navigator.clipboard.writeText(plainAnswer(answer));
    setCopied(true);
    window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopied(false), COPIED_FOR);
  };

  // Pressing the chosen thumb again takes it back.
  const rate = (value: PhaseQuestionFeedback) =>
    updateFeedback.mutate({
      phaseId,
      id: question.id,
      feedback: feedback === value ? null : value,
    });

  const read = formatMessage(capped ? messages.readRecent : messages.readAll, {
    countLabel: countLabel(inputs_count),
  });

  return (
    <div className={styles.actions}>
      {capped ? (
        <Tooltip
          content={formatMessage(messages.readCappedTooltip, {
            max: MAX_INPUTS,
          })}
        >
          <TooltipTarget className={styles.readCount}>{read}</TooltipTarget>
        </Tooltip>
      ) : (
        <span className={styles.readCount}>{read}</span>
      )}
      <IconButton
        icon={copied ? 'check-14' : 'copy-16'}
        aria-label={formatMessage(copied ? messages.copied : messages.copy)}
        onPress={copy}
      />
      <IconButton
        icon="file-chart-column-16"
        aria-label={formatMessage(messages.addToReport)}
        disabledReason={formatMessage(messages.addToReportDisabled)}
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
    </div>
  );
};

export default AnswerActions;
