import { IIdeasFilterCounts } from 'api/ideas_filter_counts/types';

import useAutoTagsCategory from '../InputManager/FilterMenu/useAutoTagsCategory';
import useChannelCategory from '../InputManager/FilterMenu/useChannelCategory';
import { FilterCategory } from '../InputManager/FilterMenu/useFilterCategories';
import useFlagsCategory from '../InputManager/FilterMenu/useFlagsCategory';
import useInputDateCategory from '../InputManager/FilterMenu/useInputDateCategory';
import { InputDatePreset } from '../InputManager/inputDate';
import useAutoTagOptions from '../InputManager/useAutoTagOptions';
import { ManagerFilters, SetFilters } from '../InputManager/useManagerParams';

interface Props {
  phaseId: string;
  filters: ManagerFilters;
  setFilters: SetFilters;
  /** Left out where no counts are shown. */
  counts?: IIdeasFilterCounts['data']['attributes'];
  /** Responses given in each stretch of time, in the whole phase. */
  inputDateCounts?: Partial<Record<InputDatePreset, number>>;
}

// The filters of a survey's responses, in the response list and in Insights.
const useResponseFilterCategories = ({
  phaseId,
  filters,
  setFilters,
  counts,
  inputDateCounts,
}: Props): FilterCategory[] => {
  // Each count follows the other filters, but not its own.
  const channelCategory = useChannelCategory({
    selected: filters.channels,
    onChange: (channels) => setFilters({ channels }),
    counts: counts?.channel,
  });
  const autoTagOptions = useAutoTagOptions(phaseId);
  const autoTagsCategory = useAutoTagsCategory({
    options: autoTagOptions,
    selected: filters.autoTags,
    onChange: (autoTags) => setFilters({ autoTags }),
    counts: counts?.auto_tag_id,
  });
  const inputDateCategory = useInputDateCategory({
    selected: filters.inputDate,
    onChange: (inputDate) => setFilters({ inputDate }),
    counts: inputDateCounts,
  });
  const flagsCategory = useFlagsCategory({
    filters,
    setFilters,
    likelySpamCount: counts?.likely_spam,
  });

  return [
    channelCategory,
    ...(flagsCategory ? [{ ...flagsCategory, isSecondary: true }] : []),
    { ...autoTagsCategory, isSecondary: true },
    { ...inputDateCategory, isSecondary: true },
  ];
};

export default useResponseFilterCategories;
