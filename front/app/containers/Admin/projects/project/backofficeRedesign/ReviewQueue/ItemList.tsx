import React from 'react';

import ListBox, { ListBoxOption } from 'design-system/ListBox';

import { IInputReviewItemData } from 'api/input_review_items/types';

import { useIntl } from 'utils/cl-intl';

import { CHANNEL_ICONS, CHANNEL_LABELS } from '../InputManager/channels';

import messages from './messages';
import { isReading, proposalSpans, titleOf } from './review';

interface Props {
  items: IInputReviewItemData[];
  selectedId: string;
  onSelect: (id: string) => void;
  isSurvey: boolean;
}

/** The messages in the queue: what each is and what AI made of it. */
const ItemList = ({ items, selectedId, onSelect, isSurvey }: Props) => {
  const { formatMessage, formatDate } = useIntl();

  const summaryOf = (item: IInputReviewItemData) => {
    const { status, ai_status, matches_answers } = item.attributes;
    if (status === 'approved') return formatMessage(messages.summaryAdded);
    if (status === 'rejected') return formatMessage(messages.summaryDiscarded);
    if (matches_answers) return formatMessage(messages.summaryMatched);
    if (isReading(item)) return formatMessage(messages.summaryReading);
    if (ai_status === 'failed') return formatMessage(messages.summaryFailed);

    return formatMessage(
      isSurvey ? messages.summaryResponses : messages.summaryIdeas,
      { count: proposalSpans(item).length }
    );
  };

  return (
    <ListBox
      aria-label={formatMessage(messages.messagesToReview)}
      selectionMode="single"
      selectedKeys={new Set([selectedId])}
      onSelectionChange={(keys) => {
        if (keys === 'all') return;
        const [key] = [...keys];
        if (typeof key === 'string') onSelect(key);
      }}
      items={items}
    >
      {(item) => {
        const { channel, received_at } = item.attributes;
        const channelLabel = formatMessage(CHANNEL_LABELS[channel]);
        const title = titleOf(item) ?? channelLabel;

        return (
          <ListBoxOption
            id={item.id}
            icon={CHANNEL_ICONS[channel]}
            textValue={title}
            description={[
              channelLabel,
              formatDate(received_at, {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              }),
              summaryOf(item),
            ].join(' · ')}
          >
            {title}
          </ListBoxOption>
        );
      }}
    </ListBox>
  );
};

export default ItemList;
