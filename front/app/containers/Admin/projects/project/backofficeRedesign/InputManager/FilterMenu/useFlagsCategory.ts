import { useIntl } from 'utils/cl-intl';

import messages from '../messages';
import { Option } from '../OptionList';
import { ManagerFilters, SetFilters } from '../useManagerParams';

import { FilterCategory } from './useFilterCategories';

type Flag = 'contentWarnings' | 'likelySpam';

interface Props {
  filters: Pick<ManagerFilters, 'contentWarnings' | 'likelySpam'>;
  setFilters: SetFilters;
  /** Each count is left out for users who may not see that flag. */
  contentWarningsCount?: number;
  likelySpamCount: number | undefined;
}

// What might need a closer look: content warnings and likely spam. One at a
// time, as an input rarely has both.
const useFlagsCategory = ({
  filters,
  setFilters,
  contentWarningsCount,
  likelySpamCount,
}: Props): FilterCategory | undefined => {
  const { formatMessage } = useIntl();
  const options: (Option & { value: Flag })[] = [];

  if (contentWarningsCount !== undefined || filters.contentWarnings) {
    options.push({
      value: 'contentWarnings',
      label: formatMessage(messages.contentWarnings),
      count: contentWarningsCount,
    });
  }
  if (likelySpamCount !== undefined || filters.likelySpam) {
    options.push({
      value: 'likelySpam',
      label: formatMessage(messages.likelySpam),
      count: likelySpamCount,
    });
  }

  if (options.length === 0) return undefined;

  const selected = options
    .map((option) => option.value)
    .filter((flag) => filters[flag]);

  return {
    key: 'flags',
    label: formatMessage(messages.filterFlags),
    icon: 'flag-16',
    options,
    selected,
    multiple: false,
    isActive: selected.length > 0,
    toggle: (value) =>
      setFilters({
        contentWarnings:
          value === 'contentWarnings' && !filters.contentWarnings,
        likelySpam: value === 'likelySpam' && !filters.likelySpam,
      }),
    clear: () => setFilters({ contentWarnings: false, likelySpam: false }),
  };
};

export default useFlagsCategory;
