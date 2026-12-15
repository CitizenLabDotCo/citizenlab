import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseAutoInsightsKeys from './keys';
import {
  AutoInsightsUnit,
  IPhaseAutoInsightsHeatmap,
  PhaseAutoInsightsKeys,
} from './types';

interface Parameters {
  phaseId: string;
  unit: AutoInsightsUnit;
  customFieldId?: string;
}

const fetchHeatmap = ({ phaseId, unit, customFieldId }: Parameters) =>
  fetcher<IPhaseAutoInsightsHeatmap>({
    path: `/phases/${phaseId}/auto_insights/heatmap`,
    action: 'get',
    queryParams: { unit, custom_field_id: customFieldId },
  });

/** The auto tags of a phase compared by the answers to a demographic question. */
const usePhaseAutoInsightsHeatmap = ({
  phaseId,
  unit,
  customFieldId,
}: Parameters) =>
  useQuery<
    IPhaseAutoInsightsHeatmap,
    CLErrors,
    IPhaseAutoInsightsHeatmap,
    PhaseAutoInsightsKeys
  >({
    queryKey: phaseAutoInsightsKeys.list({ phaseId, unit, customFieldId }),
    queryFn: () => fetchHeatmap({ phaseId, unit, customFieldId }),
    enabled: !!customFieldId,
    staleTime: 0,
  });

export default usePhaseAutoInsightsHeatmap;
