import React from 'react';

import { IInputReviewItemData } from 'api/input_review_items/types';

import { useIntl } from 'utils/cl-intl';

import ChannelLabel from '../InputManager/ChannelLabel';

import styles from './ReviewQueue.module.css';

/** The message as it was received: its channel, sender, time and text. */
const SourcePane = ({ item }: { item: IInputReviewItemData }) => {
  const { formatDate } = useIntl();
  const { channel, from_label, received_at, raw_text } = item.attributes;

  return (
    <div className={styles.source}>
      <div className={styles.sourceMeta}>
        <ChannelLabel channel={channel} />
        {from_label && <span>{from_label}</span>}
        <span className={styles.received}>
          {formatDate(received_at, {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
      <p className={styles.rawText}>{raw_text}</p>
    </div>
  );
};

export default SourcePane;
