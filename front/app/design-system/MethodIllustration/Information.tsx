import React from 'react';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './MethodIllustration.module.css';

const Information = () => {
  const { formatMessage } = useIntl();

  return (
    <div className={`${styles.illustration} ${styles.information}`}>
      <div className={`${styles.card} ${styles.padded}`}>
        <span className={styles.phase}>
          <span className={styles.step}>2</span>
          <span>
            <span className={styles.phaseTitle}>
              {formatMessage(messages.informationTitle)}
            </span>
            <span className={styles.meta}>
              {formatMessage(messages.informationDates)}
            </span>
          </span>
        </span>
        <span className={styles.text}>
          {formatMessage(messages.informationText)}
        </span>
      </div>
    </div>
  );
};

export default Information;
