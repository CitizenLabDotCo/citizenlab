import React from 'react';

import { useIntl } from 'utils/cl-intl';

import Icon from '../Icon';

import messages from './messages';
import styles from './MethodIllustration.module.css';

const Poll = () => {
  const { formatMessage } = useIntl();

  return (
    <div className={`${styles.illustration} ${styles.poll}`}>
      <div className={`${styles.card} ${styles.padded}`}>
        <span className={styles.title}>
          {formatMessage(messages.pollQuestion)}
        </span>
        <span className={styles.options}>
          <span className={`${styles.option} ${styles.chosen}`}>
            <Icon name="check-14" />
            {formatMessage(messages.pollYes)}
          </span>
          {[messages.pollNo, messages.pollNotSure].map((option) => (
            <span key={option.id} className={styles.option}>
              <span className={styles.radio} />
              {formatMessage(option)}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
};

export default Poll;
