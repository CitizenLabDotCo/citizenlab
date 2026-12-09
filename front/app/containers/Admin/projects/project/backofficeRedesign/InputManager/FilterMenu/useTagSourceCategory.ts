import { taggingSources } from 'api/ideas/types';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';
import { ManagerFilters, SetFilters } from '../useManagerParams';
import { isTaggingSource, toggled } from '../utils';

import { FilterCategory } from './useFilterCategories';

const SOURCE_LABELS = {
  resident: messages.taggedByResidents,
  manager: messages.taggedByManagers,
  ai: messages.taggedByAi,
};

interface Props {
  filters: ManagerFilters;
  setFilters: SetFilters;
  /** Inputs per source of their tags. Left out for users who may not see it. */
  counts: Record<string, number> | undefined;
}

// Both managers filter on who set the tags: residents when posting, managers
// or AI. With a tag filter, it narrows to that tag set by them.
const useTagSourceCategory = ({
  filters,
  setFilters,
  counts,
}: Props): FilterCategory | undefined => {
  const { formatMessage } = useIntl();

  if (!counts && filters.tagSources.length === 0) return undefined;

  return {
    key: 'taggedBy',
    label: formatMessage(messages.filterTaggedBy),
    icon: 'user-16',
    options: taggingSources.map((source) => ({
      value: source,
      label: formatMessage(SOURCE_LABELS[source]),
      icon: source === 'ai' ? 'sparkle-16' : 'user-16',
      count: counts?.[source] ?? 0,
    })),
    selected: filters.tagSources,
    multiple: true,
    isActive: filters.tagSources.length > 0,
    toggle: (value) => {
      if (!isTaggingSource(value)) return;
      setFilters({ tagSources: toggled(filters.tagSources, value) });
    },
    clear: () => setFilters({ tagSources: [] }),
  };
};

export default useTagSourceCategory;
