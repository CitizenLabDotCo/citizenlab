import { useIntl } from 'utils/cl-intl';

import autoTagMessages from '../AutoTag/messages';
import messages from '../messages';
import { Option } from '../OptionList';
import { ManagerFilters, SetFilters } from '../useManagerParams';
import { toggled } from '../utils';

import { FilterCategory } from './useFilterCategories';

export const UNTAGGED = 'untagged';

interface Props {
  /** The project's tags. */
  options: Option[];
  filters: ManagerFilters;
  setFilters: SetFilters;
  inputTerm: string;
  /** Inputs per tag, a parent tag counting the inputs of its subtags. */
  counts: Record<string, number> | undefined;
  /** The inputs without tags. The option shows with a count, or while it is on. */
  untaggedCount?: number;
}

// Both managers filter on the project's tags, or on the inputs without any.
// "Without tags" and a tag exclude each other.
const useTagsCategory = ({
  options,
  filters,
  setFilters,
  inputTerm,
  counts,
  untaggedCount,
}: Props): FilterCategory => {
  const { formatMessage } = useIntl();
  const tagOptions = options.map((option) => ({
    ...option,
    count: counts?.[option.value] ?? 0,
  }));

  return {
    key: 'tags',
    label: formatMessage(messages.filterTags),
    icon: 'tag-16',
    options:
      untaggedCount === undefined && !filters.untagged
        ? tagOptions
        : [
            {
              value: UNTAGGED,
              label: formatMessage(autoTagMessages.untaggedRow, { inputTerm }),
              count: untaggedCount,
            },
            ...tagOptions,
          ],
    selected: filters.untagged ? [UNTAGGED] : filters.topics,
    multiple: true,
    isActive: !!filters.untagged || filters.topics.length > 0,
    toggle: (value) =>
      value === UNTAGGED
        ? setFilters({ untagged: !filters.untagged, topics: [] })
        : setFilters({
            untagged: false,
            topics: toggled(filters.topics, value),
          }),
    clear: () => setFilters({ untagged: false, topics: [] }),
  };
};

export default useTagsCategory;
