import { IInputTopicData } from 'api/input_topics/types';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import autoTagMessages from '../AutoTag/messages';
import { ManagerFilters, SetFilters } from '../useManagerParams';
import { toggled } from '../utils';

import { FilterCategory } from './useFilterCategories';

export const UNTAGGED = 'untagged';

interface Props {
  autoTags: IInputTopicData[];
  filters: ManagerFilters;
  setFilters: SetFilters;
  inputTerm: string;
  /** Inputs per tag. */
  counts: Record<string, number> | undefined;
  untaggedCount: number | undefined;
}

// The auto tags (the project's internal tags), and the inputs without any.
// They share the `topics` filter with the Tags category, which leaves them
// out. "Without tags" and a tag exclude each other.
const useAutoTagsCategory = ({
  autoTags,
  filters,
  setFilters,
  inputTerm,
  counts,
  untaggedCount,
}: Props): FilterCategory => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const autoTagIds = autoTags.map((topic) => topic.id);
  const selectedTags = filters.topics.filter((id) => autoTagIds.includes(id));
  const otherTopics = filters.topics.filter((id) => !autoTagIds.includes(id));

  const tagOptions = autoTags.map((topic) => ({
    value: topic.id,
    label: localize(topic.attributes.full_title_multiloc),
    count: counts?.[topic.id] ?? 0,
  }));

  return {
    key: 'autoTags',
    label: formatMessage(autoTagMessages.autoTags),
    icon: 'sparkles-16',
    options:
      tagOptions.length > 0
        ? [
            {
              value: UNTAGGED,
              label: formatMessage(autoTagMessages.untaggedRow, { inputTerm }),
              count: untaggedCount,
            },
            ...tagOptions,
          ]
        : [],
    emptyLabel: formatMessage(autoTagMessages.noAutoTagsYet),
    selected: filters.untagged ? [UNTAGGED] : selectedTags,
    multiple: true,
    isActive: !!filters.untagged || selectedTags.length > 0,
    toggle: (value) =>
      value === UNTAGGED
        ? setFilters({ untagged: !filters.untagged, topics: otherTopics })
        : setFilters({
            untagged: false,
            topics: [...otherTopics, ...toggled(selectedTags, value)],
          }),
    clear: () => setFilters({ untagged: false, topics: otherTopics }),
  };
};

export default useAutoTagsCategory;
