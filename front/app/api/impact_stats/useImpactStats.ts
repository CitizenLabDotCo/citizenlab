import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';
import { NO_PLACEHOLDER_DATA } from 'utils/cl-react-query/queryClient';

import impactStatsKeys from './keys';
import { IImpactStats, ImpactStatsKeys, ImpactStatsScope } from './types';
import { getRefetchDelay } from './utils';

const fetchImpactStats = (scope: ImpactStatsScope) =>
  fetcher<IImpactStats>({
    path: '/impact_stats',
    action: 'get',
    queryParams: scope,
  });

// No placeholder: a newly picked scope must not show the previous scope's figures.
const useImpactStats = ({
  scope,
  enabled,
}: {
  scope: ImpactStatsScope;
  enabled: boolean;
}) =>
  useQuery<IImpactStats, CLErrors, IImpactStats, ImpactStatsKeys>({
    queryKey: impactStatsKeys.item(scope),
    queryFn: () => fetchImpactStats(scope),
    enabled,
    placeholderData: NO_PLACEHOLDER_DATA,
    refetchInterval: ({ state }) =>
      getRefetchDelay({
        refreshing: state.data?.data.attributes.refreshing,
        dataUpdateCount: state.dataUpdateCount,
        errorUpdateCount: state.errorUpdateCount,
      }),
  });

export default useImpactStats;
