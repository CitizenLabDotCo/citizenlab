import React from 'react';

import Icon from 'design-system/Icon';
import Text from 'design-system/Text';

import { IInputReviewItemData } from 'api/input_review_items/types';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';

import { CHANNEL_ICONS } from '../InputManager/channels';

import messages from './messages';
import receivedAt from './receivedAt';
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
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const { channel, from_label, received_at, raw_text, ai_result } =
    item.attributes;
  // AI's title for the message heads it like a subject line, as in the queue.
  const subject = ai_result.title;

  return (
    <div className={styles.message}>
      {/* The icon says where it came from, so the sender and time follow it. */}
      <p className={styles.messageMeta}>
        <Icon name={CHANNEL_ICONS[channel]} />
        {[from_label, receivedAt(new Date(received_at), locale)]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {raw_text === null ? (
        <Text variant="body" tone="tertiary">
          {formatMessage(messages.messageWiped)}
        </Text>
      ) : (
        <div className={styles.original}>
          {subject && <p className={styles.subject}>{subject}</p>}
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
        </div>
      )}
    </div>
  );
};

export default MessagePane;
