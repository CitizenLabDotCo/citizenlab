import React from 'react';

import Icon from 'design-system/Icon';

import { IIdeaData } from 'api/ideas/types';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';

import {
  AI_ATTRIBUTE_LABELS,
  AiAttributeColumn,
  languageName,
  SENTIMENT_LABELS,
} from './aiAttributes';

interface Props {
  column: AiAttributeColumn;
  idea: IIdeaData;
}

// Empty until Auto-tag ran the method on the input.
const AiAttributeValue = ({ column, idea }: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const { sentiment, language, controversial } = idea.attributes;

  if (column === 'sentiment') {
    return sentiment ? <>{formatMessage(SENTIMENT_LABELS[sentiment])}</> : null;
  }

  if (column === 'language') {
    return language ? <>{languageName(language, locale)}</> : null;
  }

  return controversial ? (
    <Icon
      name="check-14"
      aria-label={formatMessage(AI_ATTRIBUTE_LABELS.controversial)}
    />
  ) : null;
};

export default AiAttributeValue;
