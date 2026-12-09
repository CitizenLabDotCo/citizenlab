import { IIdeasFilterCounts } from 'api/ideas_filter_counts/types';
import { IInputTopicData } from 'api/input_topics/types';

import { useIntl } from 'utils/cl-intl';

import useAiAttributeCategories from '../InputManager/FilterMenu/useAiAttributeCategories';
import useAutoTagsCategory from '../InputManager/FilterMenu/useAutoTagsCategory';
import useChannelCategory from '../InputManager/FilterMenu/useChannelCategory';
import { FilterCategory } from '../InputManager/FilterMenu/useFilterCategories';
import useLikelySpamCategory from '../InputManager/FilterMenu/useLikelySpamCategory';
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
  /** Where Auto-tag is on: the project's auto tags, and the responses without any. */
  autoTags?: {
    tags: IInputTopicData[];
    untaggedCount: number | undefined;
  };
}

// The filters of a survey's responses, in the response list and in Insights.
const useResponseFilterCategories = ({
  tagOptions,
  filters,
  setFilters,
  counts,
  deletedCount,
  autoTags,
}: Props): FilterCategory[] => {
  const { formatMessage } = useIntl();
  // Each count follows the other filters, but not its own.
  const channelCategory = useChannelCategory({
    selected: filters.channels,
    onChange: (channels) => setFilters({ channels }),
    counts: counts?.channel,
  });
  // Auto tags have their own category.
  const autoTagIds = (autoTags?.tags ?? []).map((topic) => topic.id);
  const isAutoTag = (id: string) => autoTagIds.includes(id);
  const tagsCategory = useTagsCategory({
    options: tagOptions.filter((option) => !isAutoTag(option.value)),
    selected: filters.topics.filter((id) => !isAutoTag(id)),
    onChange: (topics) =>
      setFilters({ topics: [...topics, ...filters.topics.filter(isAutoTag)] }),
    counts: counts?.input_topic_id,
  });
  const autoTagsCategory = useAutoTagsCategory({
    autoTags: autoTags?.tags ?? [],
    filters,
    setFilters,
    inputTerm: 'response',
    counts: counts?.input_topic_id,
    untaggedCount: autoTags?.untaggedCount,
  });
  const aiAttributeCategories = useAiAttributeCategories({
    filters,
    setFilters,
    counts,
  });
  const likelySpamCategory = useLikelySpamCategory({
    isSelected: !!filters.likelySpam,
    onChange: (likelySpam) => setFilters({ likelySpam }),
    count: counts?.likely_spam,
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
    ...(likelySpamCategory ? [likelySpamCategory] : []),
    // What Auto-tag found out comes with AI analysis too.
    ...(autoTags ? [autoTagsCategory, ...aiAttributeCategories] : []),
    // Offered where the bin is, while it holds something or is shown.
    ...(deletedCount !== undefined && (deletedCount > 0 || filters.deleted)
      ? [deletedCategory]
      : []),
  ];
};

export default useResponseFilterCategories;
