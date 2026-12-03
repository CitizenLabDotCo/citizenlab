import React from 'react';

import Text from 'design-system/Text';

import { IInputReviewItemData } from 'api/input_review_items/types';

import { useIntl } from 'utils/cl-intl';

import ChannelLabel from '../InputManager/ChannelLabel';

import messages from './messages';
import { proposalSpans, segmentsOf } from './review';
import styles from './ReviewQueue.module.css';

interface Props {
  item: IInputReviewItemData;
  // The proposal the manager points at, whose passages stand out.
  emphasised?: number;
}

/**
 * The message as it was received, with the passages each proposal comes
 * from highlighted.
 */
const MessagePane = ({ item, emphasised }: Props) => {
  const { formatMessage, formatDate } = useIntl();
  const { channel, from_label, received_at, raw_text } = item.attributes;

  return (
    <div className={styles.message}>
      <div className={styles.messageMeta}>
        <ChannelLabel channel={channel} />
        <span>
          {[
            from_label,
            formatDate(received_at, {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            }),
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>
      {raw_text === null ? (
        <Text variant="body" tone="tertiary">
          {formatMessage(messages.messageWiped)}
        </Text>
      ) : (
        <p className={styles.messageText}>
          {segmentsOf(raw_text, proposalSpans(item)).map((segment, index) =>
            segment.proposals.length > 0 ? (
              <mark
                key={index}
                className={styles.highlight}
                data-emphasised={
                  (emphasised !== undefined &&
                    segment.proposals.includes(emphasised)) ||
                  undefined
                }
              >
                {segment.text}
              </mark>
            ) : (
              <React.Fragment key={index}>{segment.text}</React.Fragment>
            )
          )}
        </p>
      )}
    </div>
  );
};

export default MessagePane;
