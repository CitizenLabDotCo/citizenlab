import { IIdeasFilterCounts } from 'api/ideas_filter_counts/types';

import { useIntl } from 'utils/cl-intl';

import useAiAttributeCategories from '../InputManager/FilterMenu/useAiAttributeCategories';
import useChannelCategory from '../InputManager/FilterMenu/useChannelCategory';
import { FilterCategory } from '../InputManager/FilterMenu/useFilterCategories';
import useLikelySpamCategory from '../InputManager/FilterMenu/useLikelySpamCategory';
import useTagsCategory from '../InputManager/FilterMenu/useTagsCategory';
import useTagSourceCategory from '../InputManager/FilterMenu/useTagSourceCategory';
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
  /** The responses without tags. Left out where that option isn't offered. */
  untaggedCount?: number;
  /** What Auto-tag finds out comes with AI analysis. */
  hasAiAnalysis?: boolean;
}

// The filters of a survey's responses, in the response list and in Insights.
const useResponseFilterCategories = ({
  tagOptions,
  filters,
  setFilters,
  counts,
  deletedCount,
  untaggedCount,
  hasAiAnalysis = false,
}: Props): FilterCategory[] => {
  const { formatMessage } = useIntl();
  // Each count follows the other filters, but not its own.
  const channelCategory = useChannelCategory({
    selected: filters.channels,
    onChange: (channels) => setFilters({ channels }),
    counts: counts?.channel,
  });
  const tagsCategory = useTagsCategory({
    options: tagOptions,
    filters,
    setFilters,
    inputTerm: 'response',
    counts: counts?.input_topic_id,
    untaggedCount,
  });
  const tagSourceCategory = useTagSourceCategory({
    filters,
    setFilters,
    counts: counts?.tag_source,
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
    ...(tagSourceCategory ? [tagSourceCategory] : []),
    ...(likelySpamCategory ? [likelySpamCategory] : []),
    ...(hasAiAnalysis ? aiAttributeCategories : []),
    // Offered where the bin is, while it holds something or is shown.
    ...(deletedCount !== undefined && (deletedCount > 0 || filters.deleted)
      ? [deletedCategory]
      : []),
  ];
};

export default useResponseFilterCategories;
