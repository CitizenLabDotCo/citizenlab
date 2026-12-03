import React from 'react';

import { IIdeaData } from 'api/ideas/types';

import { useIntl } from 'utils/cl-intl';

import AutoTagList from '../AutoTag/AutoTagList';
import autoTagMessages from '../AutoTag/messages';
import { autoTopicIds } from '../utils';

import PropertyRow from './PropertyRow';

interface Props {
  idea: IIdeaData;
}

// The tags AI put on an idea or a survey response, apart from the others.
const AutoTagsProperty = ({ idea }: Props) => {
  const { formatMessage } = useIntl();
  const label = formatMessage(autoTagMessages.autoTags);

  if (autoTopicIds(idea).length === 0) return null;

  return (
    <PropertyRow label={label}>
      <AutoTagList idea={idea} label={label} />
    </PropertyRow>
  );
};

export default AutoTagsProperty;
