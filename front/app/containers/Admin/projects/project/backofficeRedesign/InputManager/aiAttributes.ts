import { IdeaSentiment, ideaSentiments } from 'api/ideas/types';

import { MessageDescriptor } from 'utils/cl-intl';

import messages from './messages';
import { ManagerFilters } from './useManagerParams';

// What Auto-tag finds out about an input that is not a tag: optional columns
// and filters of both managers.
export const aiAttributeColumns = [
  'sentiment',
  'language',
  'controversial',
] as const;

export type AiAttributeColumn = (typeof aiAttributeColumns)[number];

export const AI_ATTRIBUTE_LABELS: Record<AiAttributeColumn, MessageDescriptor> =
  {
    sentiment: messages.sentimentColumn,
    language: messages.languageColumn,
    controversial: messages.controversialColumn,
  };

export const SENTIMENT_LABELS: Record<IdeaSentiment, MessageDescriptor> = {
  positive: messages.sentimentPositive,
  negative: messages.sentimentNegative,
  neutral: messages.sentimentNeutral,
};

export const isSentiment = (value: unknown): value is IdeaSentiment =>
  ideaSentiments.some((sentiment) => sentiment === value);

export const isAiAttributeColumn = (
  value: unknown
): value is AiAttributeColumn =>
  aiAttributeColumns.some((column) => column === value);

/** The language's name in the reader's language, or the code if unknown. */
export const languageName = (code: string, locale: string) => {
  try {
    return (
      new Intl.DisplayNames([locale], { type: 'language' }).of(code) ?? code
    );
  } catch {
    return code;
  }
};

export const hasAiAttributeFilters = (filters: ManagerFilters) =>
  filters.sentiments.length > 0 ||
  filters.languages.length > 0 ||
  !!filters.controversial;
