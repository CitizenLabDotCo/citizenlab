import React from 'react';

import styles from './AiLoader.module.css';
import '../tokens.css';

type Props = {
  // 14 in a line of text, 28 alone in an empty panel.
  size?: 14 | 28;
  // The step the assistant is running, such as "Answering from 12 ideas…".
  // Without it the dots are decorative: the surrounding text says what runs.
  label?: string;
};

const DOTS = ['north', 'east', 'south', 'west', 'centre'] as const;

// The assistant at work: five dots, the outer four pulse in turn. Only for the
// assistant; any other wait keeps the Spinner.
const AiLoader = ({ size = 14, label }: Props) => {
  const dots = (
    <span className={`${styles.loader} ${styles[`size${size}`]}`} aria-hidden>
      {DOTS.map((dot) => (
        <span key={dot} className={`${styles.dot} ${styles[dot]}`} />
      ))}
    </span>
  );

  if (!label) return dots;

  return (
    <span className={styles.step} role="status">
      {dots}
      <span className={styles.running}>{label}</span>
    </span>
  );
};

export default AiLoader;
