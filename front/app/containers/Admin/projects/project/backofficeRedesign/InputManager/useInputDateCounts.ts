import { IIdeasFilterCountsQueryParameters } from 'api/ideas_filter_counts/types';
import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';

import { InputDatePreset, publishedSince } from './inputDate';

/** The inputs published in each stretch of the Input date filter, in the
 * given scope: one request per preset. */
const useInputDateCounts = (
  scope: IIdeasFilterCountsQueryParameters
): Partial<Record<InputDatePreset, number>> => {
  const lastWeek = useIdeasFilterCounts({
    ...scope,
    published_at_from: publishedSince('last_7_days'),
  });
  const lastMonth = useIdeasFilterCounts({
    ...scope,
    published_at_from: publishedSince('last_30_days'),
  });
  const lastQuarter = useIdeasFilterCounts({
    ...scope,
    published_at_from: publishedSince('last_3_months'),
  });
  const lastYear = useIdeasFilterCounts({
    ...scope,
    published_at_from: publishedSince('last_year'),
  });

  return {
    last_7_days: lastWeek.data?.data.attributes.total,
    last_30_days: lastMonth.data?.data.attributes.total,
    last_3_months: lastQuarter.data?.data.attributes.total,
    last_year: lastYear.data?.data.attributes.total,
  };
};

export default useInputDateCounts;
