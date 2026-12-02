import React from 'react';

import { IInputReviewItemData } from 'api/input_review_items/types';

import { useIntl } from 'utils/cl-intl';

import ChannelLabel from '../InputManager/ChannelLabel';

import { REJECT_REASON_LABELS } from './reasons';
import styles from './ReviewQueue.module.css';

/** Rejected messages: what is left of them once their text is wiped. */
const RejectedList = ({ items }: { items: IInputReviewItemData[] }) => {
  const { formatMessage, formatDate } = useIntl();

  return (
    <ul className={styles.rejectedList}>
      {items.map((item) => {
        const { channel, from_label, reject_reason, reject_note, reviewed_at } =
          item.attributes;

        return (
          <li key={item.id} className={styles.rejectedItem}>
            <ChannelLabel channel={channel} />
            {from_label && <span>{from_label}</span>}
            {reject_reason && (
              <span>{formatMessage(REJECT_REASON_LABELS[reject_reason])}</span>
            )}
            {reject_note && <span>“{reject_note}”</span>}
            {reviewed_at && (
              <span>
                {formatDate(reviewed_at, { day: 'numeric', month: 'short' })}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default RejectedList;
