import React from 'react';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './MethodIllustration.module.css';

// Mouth curves from sad to happy, as on the front-office sentiment scale.
const MOUTHS = [
  'M8.5 18.5c2.5-3 6.5-3 9 0',
  'M9 17.5c2.5-1.5 5.5-1.5 8 0',
  'M9 17h8',
  'M9 16.5c2.5 1.5 5.5 1.5 8 0',
  'M8.5 15.5c2.5 3 6.5 3 9 0',
];

const Survey = () => {
  const { formatMessage } = useIntl();

  return (
    <div className={`${styles.illustration} ${styles.survey}`}>
      <div className={`${styles.card} ${styles.padded}`}>
        <span className={styles.meta}>
          {formatMessage(messages.surveyPage)}
        </span>
        <span className={styles.title}>
          {formatMessage(messages.surveyQuestion)}
        </span>
        <span className={styles.faces}>
          {MOUTHS.map((mouth) => (
            <svg key={mouth} className={styles.face} viewBox="0 0 26 26">
              <circle cx="13" cy="13" r="12.5" />
              <circle cx="9.5" cy="10.5" r="1" stroke="none" />
              <circle cx="16.5" cy="10.5" r="1" stroke="none" />
              <path d={mouth} fill="none" />
            </svg>
          ))}
        </span>
      </div>
    </div>
  );
};

export default Survey;
