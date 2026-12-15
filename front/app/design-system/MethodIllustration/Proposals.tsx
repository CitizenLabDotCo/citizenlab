import React from 'react';

import { useIntl } from 'utils/cl-intl';

import Icon from '../Icon';

import messages from './messages';
import styles from './MethodIllustration.module.css';

const Proposals = () => {
  const { formatMessage } = useIntl();

  return (
    <div className={`${styles.illustration} ${styles.proposals}`}>
      <div className={`${styles.card} ${styles.compact}`}>
        <span className={styles.title}>
          {formatMessage(messages.proposalTitle)}
        </span>
        <span className={`${styles.row} ${styles.meta}`}>
          <span className={styles.avatar}>S</span>
          {formatMessage(messages.twoDaysAgo)}
        </span>
        <span className={styles.row}>
          <span className={styles.votes}>
            <Icon name="thumbs-up-16" />
            <span className={styles.count}>128</span>/ 300
          </span>
          <span className={styles.status}>
            {formatMessage(messages.proposalStatus)}
          </span>
        </span>
        <span className={styles.bar}>
          {/* 128 of the 300 votes needed */}
          <span className={styles.barFill} style={{ width: '43%' }} />
        </span>
        <span className={styles.meta}>
          {formatMessage(messages.proposalDaysLeft)}
        </span>
      </div>
    </div>
  );
};

export default Proposals;
