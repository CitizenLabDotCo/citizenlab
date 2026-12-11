import { IIdeasFilterCounts } from 'api/ideas_filter_counts/types';

import { useIntl } from 'utils/cl-intl';

import useChannelCategory from '../InputManager/FilterMenu/useChannelCategory';
import { FilterCategory } from '../InputManager/FilterMenu/useFilterCategories';
import useFlagsCategory from '../InputManager/FilterMenu/useFlagsCategory';
import useTagListCategory from '../InputManager/FilterMenu/useTagListCategory';
import useTagsCategory from '../InputManager/FilterMenu/useTagsCategory';
import { Option } from '../InputManager/OptionList';
import { ManagerFilters, SetFilters } from '../InputManager/useManagerParams';

import messages from './messages';
import useDeletedCategory from './useDeletedCategory';

interface Props {
  tagOptions: Option[];
  filters: ManagerFilters;
  setFilters: SetFilters;
  /** Left out where no counts are shown. */
  counts?: IIdeasFilterCounts['data']['attributes'];
  /** The count of responses in the bin. Left out where the bin isn't offered. */
  deletedCount?: number;
}

// The filters of a survey's responses, in the response list and in Insights.
const useResponseFilterCategories = ({
  tagOptions,
  filters,
  setFilters,
  counts,
  deletedCount,
}: Props): FilterCategory[] => {
  const { formatMessage } = useIntl();
  // Each count follows the other filters, but not its own.
  const channelCategory = useChannelCategory({
    selected: filters.channels,
    onChange: (channels) => setFilters({ channels }),
    counts: counts?.channel,
  });
  const tagsCategory = useTagsCategory({
    source: 'people',
    options: tagOptions,
    selected: filters.tags,
    onChange: (tags) => setFilters({ tags }),
    counts: counts?.input_topic_id_by_people,
  });
  const autoTagsCategory = useTagsCategory({
    source: 'ai',
    options: tagOptions,
    selected: filters.autoTags,
    onChange: (autoTags) => setFilters({ autoTags }),
    counts: counts?.input_topic_id_by_ai,
  });
  const tagListCategory = useTagListCategory({
    options: tagOptions,
    filters,
    setFilters,
    inputTerm: 'response',
  });
  const flagsCategory = useFlagsCategory({
    filters,
    setFilters,
    likelySpamCount: counts?.likely_spam,
  });

  const deletedCategory = useDeletedCategory({
    optionLabel: formatMessage(messages.deletedResponses),
    isSelected: !!filters.deleted,
    onChange: (deleted) => setFilters({ deleted }),
    count: deletedCount,
  });

  return [
    channelCategory,
    tagsCategory,
    ...(flagsCategory ? [{ ...flagsCategory, isSecondary: true }] : []),
    { ...autoTagsCategory, isSecondary: true },
    tagListCategory,
    // Offered where the bin is, while it holds something or is shown.
    ...(deletedCount !== undefined && (deletedCount > 0 || filters.deleted)
      ? [{ ...deletedCategory, isSecondary: true }]
      : []),
  ];
};

export default useResponseFilterCategories;
