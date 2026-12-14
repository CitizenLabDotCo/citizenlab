import React from 'react';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './MethodIllustration.module.css';

const Voting = () => {
  const { formatMessage } = useIntl();

  const results = [
    {
      rank: 1,
      title: messages.votingCrossing,
      result: messages.votingCrossingResult,
      share: '40%',
    },
    {
      rank: 2,
      title: messages.votingTrees,
      result: messages.votingTreesResult,
      share: '33%',
    },
  ];

  return (
    <div className={`${styles.illustration} ${styles.voting}`}>
      {results.map(({ rank, title, result, share }) => (
        <div key={rank} className={styles.card}>
          <span className={styles.rank}>#{rank}</span>
          <span className={styles.result}>
            <span className={styles.title}>{formatMessage(title)}</span>
            <span className={styles.accent}>{formatMessage(result)}</span>
            <span className={styles.bar}>
              <span className={styles.barFill} style={{ width: share }} />
            </span>
          </span>
        </div>
      ))}
    </div>
  );
};

export default Voting;
