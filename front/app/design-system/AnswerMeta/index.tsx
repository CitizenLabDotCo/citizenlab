import React, { ReactNode } from 'react';

import Tooltip, { TooltipTarget } from '../Tooltip';

import styles from './AnswerMeta.module.css';
import '../tokens.css';

type Props = {
  // What the assistant read, such as "Read all 124 ideas".
  read: string;
  // Why the assistant may not read everything, such as its limit per answer.
  readTooltip: string;
  // When the answer was made, such as "Just now".
  time: string;
  // The full date and time.
  timeTooltip: string;
  // The answer's actions, as ghost IconButtons: Copy, Retry, Good, Bad.
  children: ReactNode;
};

// The line under an answer of the assistant: what it read and when, then
// what can be done with the answer.
const AnswerMeta = ({
  read,
  readTooltip,
  time,
  timeTooltip,
  children,
}: Props) => (
  <div className={styles.answerMeta}>
    <p className={styles.facts}>
      <Tooltip content={readTooltip}>
        <TooltipTarget className={styles.fact}>{read}</TooltipTarget>
      </Tooltip>
      <span aria-hidden> · </span>
      <Tooltip content={timeTooltip}>
        <TooltipTarget className={styles.fact}>{time}</TooltipTarget>
      </Tooltip>
    </p>
    <div className={styles.actions}>{children}</div>
  </div>
);

export default AnswerMeta;
