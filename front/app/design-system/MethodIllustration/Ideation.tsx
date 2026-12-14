import React from 'react';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './MethodIllustration.module.css';

const Ideation = () => {
  const { formatMessage } = useIntl();

  const ideas = [
    { title: messages.ideaPotholes, initial: 'M', age: messages.twoDaysAgo },
    { title: messages.ideaShade, initial: 'A', age: messages.fiveDaysAgo },
  ];

  return (
    <div className={`${styles.illustration} ${styles.ideation}`}>
      {ideas.map(({ title, initial, age }) => (
        <div key={initial} className={`${styles.card} ${styles.compact}`}>
          <span className={styles.title}>{formatMessage(title)}</span>
          <span className={`${styles.row} ${styles.meta}`}>
            <span className={styles.avatar}>{initial}</span>
            {formatMessage(age)}
          </span>
        </div>
      ))}
    </div>
  );
};

export default Ideation;
