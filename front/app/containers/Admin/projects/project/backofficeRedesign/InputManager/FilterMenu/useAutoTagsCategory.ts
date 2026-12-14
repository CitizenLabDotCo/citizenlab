import { useIntl } from 'utils/cl-intl';

import autoTagMessages from '../AutoTag/messages';
import messages from '../messages';
import { Option } from '../OptionList';
import { toggled } from '../utils';

import { FilterCategory } from './useFilterCategories';

interface Props {
  /** The tags of the phase's main analysis. */
  options: Option[];
  selected: string[];
  onChange: (selected: string[]) => void;
  /** Inputs per auto tag. */
  counts: Record<string, number> | undefined;
}

// The Auto tags filter. It lists only the tags on inputs, unless picked.
const useAutoTagsCategory = ({
  options,
  selected,
  onChange,
  counts,
}: Props): FilterCategory => {
  const { formatMessage } = useIntl();
  const used = options
    .map((option) => ({ ...option, count: counts?.[option.value] ?? 0 }))
    .filter((option) => option.count > 0 || selected.includes(option.value));

  return {
    key: 'autoTags',
    label: formatMessage(autoTagMessages.autoTags),
    icon: 'tag-16',
    options: used,
    search: {
      label: formatMessage(messages.filterOptions),
      placeholder: formatMessage(messages.filterOptionsPlaceholder),
    },
    emptyLabel: formatMessage(messages.noAutoTagsYet),
    selected,
    multiple: true,
    isActive: selected.length > 0,
    toggle: (value) => onChange(toggled(selected, value)),
    clear: () => onChange([]),
  };
};

export default useAutoTagsCategory;
