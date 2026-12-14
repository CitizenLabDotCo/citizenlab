import { ideaSentiments } from 'api/ideas/types';
import { IIdeasFilterCounts } from 'api/ideas_filter_counts/types';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';

import {
  AI_ATTRIBUTE_LABELS,
  isSentiment,
  languageName,
  SENTIMENT_LABELS,
} from '../aiAttributes';
import messages from '../messages';
import { ManagerFilters, SetFilters } from '../useManagerParams';
import { toggled } from '../utils';

import { FilterCategory } from './useFilterCategories';

const CONTROVERSIAL = 'controversial';

type Counts = Pick<
  IIdeasFilterCounts['data']['attributes'],
  'sentiment' | 'language' | 'controversial'
>;

interface Props {
  filters: ManagerFilters;
  setFilters: SetFilters;
  /** Left out for users who may not see what Auto-tag found. */
  counts: Counts | undefined;
}

// Both managers filter on what Auto-tag found out about the inputs: their
// sentiment, language and whether they are controversial. Hidden from users
// who may not see it.
const useAiAttributeCategories = ({
  filters,
  setFilters,
  counts,
}: Props): FilterCategory[] => {
  const { formatMessage } = useIntl();
  const locale = useLocale();

  if (!counts?.sentiment && filters.sentiments.length === 0) return [];

  const languages = Object.keys(counts?.language ?? {}).sort();
  const controversialLabel = formatMessage(AI_ATTRIBUTE_LABELS.controversial);
  const hasSentiments = Object.keys(counts?.sentiment ?? {}).length > 0;

  return [
    {
      key: 'sentiment',
      label: formatMessage(AI_ATTRIBUTE_LABELS.sentiment),
      icon: 'thumbs-up-16',
      options: hasSentiments
        ? ideaSentiments.map((sentiment) => ({
            value: sentiment,
            label: formatMessage(SENTIMENT_LABELS[sentiment]),
            count: counts?.sentiment?.[sentiment] ?? 0,
          }))
        : [],
      emptyLabel: formatMessage(messages.noSentimentYet),
      selected: filters.sentiments,
      multiple: true,
      isActive: filters.sentiments.length > 0,
      toggle: (value) => {
        if (!isSentiment(value)) return;
        setFilters({ sentiments: toggled(filters.sentiments, value) });
      },
      clear: () => setFilters({ sentiments: [] }),
    },
    {
      key: 'language',
      label: formatMessage(AI_ATTRIBUTE_LABELS.language),
      icon: 'nav-messaging-16',
      options: languages.map((language) => ({
        value: language,
        label: languageName(language, locale),
        count: counts?.language?.[language] ?? 0,
      })),
      emptyLabel: formatMessage(messages.noLanguageYet),
      selected: filters.languages,
      multiple: true,
      isActive: filters.languages.length > 0,
      toggle: (value) =>
        setFilters({ languages: toggled(filters.languages, value) }),
      clear: () => setFilters({ languages: [] }),
    },
    {
      key: 'controversial',
      label: controversialLabel,
      icon: 'thumbs-down-16',
      options: [
        {
          value: CONTROVERSIAL,
          label: controversialLabel,
          count: counts?.controversial?.true ?? 0,
        },
      ],
      selected: filters.controversial ? [CONTROVERSIAL] : [],
      multiple: false,
      isToggle: true,
      isActive: !!filters.controversial,
      toggle: () => setFilters({ controversial: !filters.controversial }),
      clear: () => setFilters({ controversial: false }),
    },
  ];
};

export default useAiAttributeCategories;
