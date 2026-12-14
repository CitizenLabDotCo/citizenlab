import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import impactStatsKeys from './keys';
import { IImpactStats, ImpactStatsKeys, ImpactStatsScope } from './types';
import { getRefetchDelay } from './utils';

export const fetchImpactStats = (scope: ImpactStatsScope) =>
  fetcher<IImpactStats>({
    path: '/impact_stats',
    action: 'get',
    queryParams: scope,
  });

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
    refetchInterval: ({ state }) =>
      getRefetchDelay({
        refreshing: state.data?.data.attributes.refreshing,
        dataUpdateCount: state.dataUpdateCount,
        errorUpdateCount: state.errorUpdateCount,
      }),
  });

export default useImpactStats;
