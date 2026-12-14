import React from 'react';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './MethodIllustration.module.css';

const DocumentAnnotation = () => {
  const { formatMessage } = useIntl();

  return (
    <div className={`${styles.illustration} ${styles.document}`}>
      <div className={`${styles.card} ${styles.padded}`}>
        <span className={styles.title}>
          {formatMessage(messages.documentTitle)}
        </span>
        <span className={styles.passage}>
          <span className={styles.highlight}>
            {formatMessage(messages.documentHighlight)}
          </span>
          {formatMessage(messages.documentText)}
        </span>
      </div>
      <span className={styles.comment}>
        <span className={styles.avatar}>S</span>
        {formatMessage(messages.documentComment)}
      </span>
    </div>
  );
};

export default DocumentAnnotation;
