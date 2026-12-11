import { useIntl } from 'utils/cl-intl';

import autoTagMessages from '../AutoTag/messages';
import messages from '../messages';
import { Option } from '../OptionList';
import { toggled } from '../utils';

import { FilterCategory } from './useFilterCategories';

interface Props {
  source: 'people' | 'ai';
  /** The project's tags. */
  options: Option[];
  selected: string[];
  onChange: (selected: string[]) => void;
  /** Inputs per tag set by this source, a parent counting its subtags. */
  counts: Record<string, number> | undefined;
}

// The Tags filter (tags a resident or manager set) and the Auto tags filter
// (tags AI set). Each lists only the tags its source used, unless picked.
const useTagsCategory = ({
  source,
  options,
  selected,
  onChange,
  counts,
}: Props): FilterCategory => {
  const { formatMessage } = useIntl();
  const used = options
    .map((option) => ({ ...option, count: counts?.[option.value] ?? 0 }))
    .filter((option) => option.count > 0 || selected.includes(option.value));
  const label = formatMessage(
    source === 'ai' ? autoTagMessages.autoTags : messages.filterTags
  );

  return {
    key: source === 'ai' ? 'autoTags' : 'tags',
    label,
    icon: 'tag-16',
    // As drawn: the tags people set show the tag icon, the auto tags none.
    options:
      source === 'ai'
        ? used
        : used.map((option) => ({ ...option, icon: 'tag-16' })),
    search: {
      label: formatMessage(messages.filterOptions),
      placeholder: formatMessage(messages.filterOptionsPlaceholder),
    },
    emptyLabel:
      source === 'ai' ? formatMessage(messages.noAutoTagsYet) : undefined,
    selected,
    multiple: true,
    isActive: selected.length > 0,
    toggle: (value) => onChange(toggled(selected, value)),
    clear: () => onChange([]),
  };
};

export default useTagsCategory;
