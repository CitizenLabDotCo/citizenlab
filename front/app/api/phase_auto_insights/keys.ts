import { QueryKeys } from 'utils/cl-react-query/types';

import { AutoInsightsUnit } from './types';

const baseKey = { type: 'phase_auto_insights' };

const phaseAutoInsightsKeys = {
  all: () => [baseKey],
  items: () => [{ ...baseKey, operation: 'item' }],
  item: ({ phaseId }: { phaseId: string }) => [
    { ...baseKey, operation: 'item', parameters: { phaseId } },
  ],
  // The heatmaps: one per unit and demographic question.
  lists: () => [{ ...baseKey, operation: 'list' }],
  list: (parameters: {
    phaseId: string;
    unit: AutoInsightsUnit;
    customFieldId?: string;
  }) => [{ ...baseKey, operation: 'list', parameters }],
} satisfies QueryKeys;

export default phaseAutoInsightsKeys;
