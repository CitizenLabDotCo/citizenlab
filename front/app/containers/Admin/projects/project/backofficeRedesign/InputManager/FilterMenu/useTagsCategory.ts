import { useIntl } from 'utils/cl-intl';

import messages from '../messages';
import { Option } from '../OptionList';
import { toggled } from '../utils';

import { FilterCategory } from './useFilterCategories';

interface Props {
  /** The project's tags. */
  options: Option[];
  selected: string[];
  onChange: (tagIds: string[]) => void;
  /** Inputs per tag, a parent tag counting the inputs of its subtags. */
  counts: Record<string, number> | undefined;
}

// Both managers filter on the project's tags.
const useTagsCategory = ({
  options,
  selected,
  onChange,
  counts,
}: Props): FilterCategory => {
  const { formatMessage } = useIntl();

  return {
    key: 'tags',
    label: formatMessage(messages.filterTags),
    icon: 'tag-16',
    options: options.map((option) => ({
      ...option,
      count: counts?.[option.value] ?? 0,
    })),
    selected,
    multiple: true,
    isActive: selected.length > 0,
    toggle: (value) => onChange(toggled(selected, value)),
    clear: () => onChange([]),
  };
};

export default useTagsCategory;
