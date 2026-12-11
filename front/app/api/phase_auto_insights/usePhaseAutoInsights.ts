import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseAutoInsightsKeys from './keys';
import { IPhaseAutoInsights, PhaseAutoInsightsKeys } from './types';

const fetchPhaseAutoInsights = (phaseId: string) =>
  fetcher<IPhaseAutoInsights>({
    path: `/phases/${phaseId}/auto_insights`,
    action: 'get',
  });

/** The groups of people that stand out on the auto tags of a phase. */
const usePhaseAutoInsights = (phaseId: string, { enabled = true } = {}) =>
  useQuery<
    IPhaseAutoInsights,
    CLErrors,
    IPhaseAutoInsights,
    PhaseAutoInsightsKeys
  >({
    queryKey: phaseAutoInsightsKeys.item({ phaseId }),
    queryFn: () => fetchPhaseAutoInsights(phaseId),
    enabled,
    // Tags and participation change in Manage, on another tab.
    staleTime: 0,
  });

export default usePhaseAutoInsights;
