import React from 'react';

import { ReferencePreview } from 'design-system/ReferenceChip';

import useIdeaById from 'api/ideas/useIdeaById';

import { useIntl } from 'utils/cl-intl';

import { CHANNEL_LABELS } from '../channels';

import messages from './messages';
import useCitedInputTitle from './useCitedInputTitle';

interface Props {
  inputId: string;
  number: number;
  // The words the answer quotes from the input.
  quote: string | undefined;
}

// What a citation's card says: the cited input, who sent it and how, and
// the passage the answer quotes. The card only renders while open, so the
// input loads on hover.
const CitationPreview = ({ inputId, number, quote }: Props) => {
  const { formatMessage } = useIntl();
  const title = useCitedInputTitle(inputId, number);
  const { data: input } = useIdeaById(inputId);
  const attributes = input?.data.attributes;
  const meta =
    attributes &&
    [
      attributes.author_name ?? formatMessage(messages.anonymousAuthor),
      // Survey responses are not public, so they have no likes.
      attributes.supports_public_visibility &&
        formatMessage(messages.likesCount, { count: attributes.likes_count }),
      attributes.channel && formatMessage(CHANNEL_LABELS[attributes.channel]),
    ]
      .filter(Boolean)
      .join(' · ');

  return <ReferencePreview title={title} meta={meta} passage={quote} />;
};

export default CitationPreview;
