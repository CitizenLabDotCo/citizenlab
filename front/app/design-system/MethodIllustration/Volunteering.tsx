import React from 'react';

import { useIntl } from 'utils/cl-intl';

import Icon from '../Icon';

import messages from './messages';
import styles from './MethodIllustration.module.css';

const Volunteering = () => {
  const { formatMessage } = useIntl();

  return (
    <div className={`${styles.illustration} ${styles.volunteering}`}>
      <div className={styles.card}>
        <span className={styles.cover}>
          <Icon name="image-14" />
        </span>
        <span className={styles.cause}>
          <span className={styles.title}>
            {formatMessage(messages.volunteeringTitle)}
          </span>
          <span className={styles.meta}>
            {formatMessage(messages.volunteeringCount)}
          </span>
        </span>
      </div>
    </div>
  );
};

export default Volunteering;
