import React from 'react';

import FilterBar, { FilterChip } from 'design-system/FilterBar';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';

import { FilterCategory, FilterCategoryKey } from './useFilterCategories';
import 'design-system/tokens.css';

interface Props {
  categories: FilterCategory[];
  /** Set when the list is filtered by exactly one of the stats. */
  preset?: { label: string; onRemove: () => void };
  /** Set when the list shows only the inputs an AI answer cites. */
  cited?: { label: string; onRemove: () => void };
  /** Set where no search field shows the search, as in Insights. */
  search?: { label: string; onRemove: () => void };
  onClearAll: () => void;
}

// The filters a stat sets; its chip stands in for theirs.
const PRESET_KEYS: FilterCategoryKey[] = [
  'status',
  'assignee',
  'reply',
  'recent',
  'flags',
];

const FilterChips = ({
  categories,
  preset,
  cited,
  search,
  onClearAll,
}: Props) => {
  const { formatMessage } = useIntl();
  const activeCategories = categories.filter((category) => category.isActive);
  const chipCategories = preset
    ? activeCategories.filter((category) => !PRESET_KEYS.includes(category.key))
    : activeCategories;

  if (activeCategories.length === 0 && !cited && !search) return null;

  return (
    <FilterBar onClear={onClearAll}>
      {search && <FilterChip label={search.label} onRemove={search.onRemove} />}
      {cited && <FilterChip label={cited.label} onRemove={cited.onRemove} />}
      {preset && <FilterChip label={preset.label} onRemove={preset.onRemove} />}
      {chipCategories.map((category) =>
        category.isToggle ? (
          <FilterChip
            key={category.key}
            label={category.label}
            icon={category.icon}
            onRemove={category.clear}
          />
        ) : (
          <FilterChip
            key={category.key}
            label={category.label}
            icon={category.icon}
            operator={formatMessage(messages.is)}
            value={category.options
              .filter((option) => category.selected.includes(option.value))
              .map((option) => option.label)
              .join(', ')}
            onRemove={category.clear}
          />
        )
      )}
    </FilterBar>
  );
};

export default FilterChips;
