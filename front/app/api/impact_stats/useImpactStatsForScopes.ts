import { useQueries } from '@tanstack/react-query';

import fetcher from 'utils/cl-react-query/fetcher';
import { NO_PLACEHOLDER_DATA } from 'utils/cl-react-query/queryClient';

import impactStatsKeys from './keys';
import {
  IImpactStats,
  IImpactStatsAttributes,
  ImpactStatsScope,
} from './types';
import { getRefetchDelay } from './utils';

const fetchImpactStats = (scope: ImpactStatsScope) =>
  fetcher<IImpactStats>({
    path: '/impact_stats',
    action: 'get',
    queryParams: scope,
  });

// The figures of several scopes at once, in the order of the scopes asked for. A scope whose
// figures are loading, failed or not found gives undefined. No placeholder: the figures of
// one scope must never show in place of another's while it loads.
const useImpactStatsForScopes = ({
  scopes,
  enabled,
}: {
  scopes: ImpactStatsScope[];
  enabled: boolean;
}): (IImpactStatsAttributes | undefined)[] =>
  useQueries({
    queries: scopes.map((scope) => ({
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
    })),
    combine: (results) => results.map((result) => result.data?.data.attributes),
  });

export default useImpactStatsForScopes;
