import React from 'react';

import { useIntl } from 'utils/cl-intl';

import Icon from '../Icon';

import messages from './messages';
import styles from './MethodIllustration.module.css';

const CommonGround = () => {
  const { formatMessage } = useIntl();

  return (
    <div className={`${styles.illustration} ${styles.commonGround}`}>
      <div className={`${styles.card} ${styles.padded}`}>
        <span className={styles.meta}>
          {formatMessage(messages.statementCount)}
        </span>
        <span className={styles.title}>
          {formatMessage(messages.statement)}
        </span>
        <span className={styles.options}>
          <span className={styles.option}>
            <span className={`${styles.mark} ${styles.agree}`}>
              <Icon name="check-14" />
            </span>
            {formatMessage(messages.agree)}
          </span>
          <span className={styles.option}>
            <span className={styles.mark} />
            {formatMessage(messages.unsure)}
          </span>
          <span className={styles.option}>
            <span className={`${styles.mark} ${styles.disagree}`}>
              <Icon name="x-14" />
            </span>
            {formatMessage(messages.disagree)}
          </span>
        </span>
      </div>
    </div>
  );
};

export default CommonGround;
