import { IIdeasFilterCounts } from 'api/ideas_filter_counts/types';

import useChannelCategory from '../InputManager/FilterMenu/useChannelCategory';
import { FilterCategory } from '../InputManager/FilterMenu/useFilterCategories';
import useLikelySpamCategory from '../InputManager/FilterMenu/useLikelySpamCategory';
import useTagsCategory from '../InputManager/FilterMenu/useTagsCategory';
import { Option } from '../InputManager/OptionList';
import { ManagerFilters, SetFilters } from '../InputManager/useManagerParams';

interface Props {
  tagOptions: Option[];
  filters: ManagerFilters;
  setFilters: SetFilters;
  /** Left out where no counts are shown. */
  counts?: IIdeasFilterCounts['data']['attributes'];
}

// The filters of a survey's responses, in the response list and in Insights.
const useResponseFilterCategories = ({
  tagOptions,
  filters,
  setFilters,
  counts,
}: Props): FilterCategory[] => {
  // Each count follows the other filters, but not its own.
  const channelCategory = useChannelCategory({
    selected: filters.channels,
    onChange: (channels) => setFilters({ channels }),
    counts: counts?.channel,
  });
  const tagsCategory = useTagsCategory({
    options: tagOptions,
    selected: filters.topics,
    onChange: (topics) => setFilters({ topics }),
    counts: counts?.input_topic_id,
  });
  const likelySpamCategory = useLikelySpamCategory({
    isSelected: !!filters.likelySpam,
    onChange: (likelySpam) => setFilters({ likelySpam }),
    count: counts?.likely_spam,
  });

  return likelySpamCategory
    ? [channelCategory, tagsCategory, likelySpamCategory]
    : [channelCategory, tagsCategory];
};

export default useResponseFilterCategories;
