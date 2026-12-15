import React from 'react';

import ListBox, { ListBoxOption } from 'design-system/ListBox';

import { IInputReviewItemData } from 'api/input_review_items/types';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';

import { CHANNEL_ICONS, CHANNEL_LABELS } from '../InputManager/channels';

import messages from './messages';
import receivedAt from './receivedAt';
import { isReading, proposalSpans, titleOf } from './review';

interface Props {
  items: IInputReviewItemData[];
  selectedId: string;
  onSelect: (id: string) => void;
  isSurvey: boolean;
}

/** The messages in the queue: what each is and what AI made of it. */
const ItemList = ({ items, selectedId, onSelect, isSurvey }: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();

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
      variant="nav"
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
              receivedAt(new Date(received_at), locale),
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
