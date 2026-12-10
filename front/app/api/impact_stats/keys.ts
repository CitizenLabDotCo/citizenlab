import { QueryKeys } from 'utils/cl-react-query/types';

import { ImpactStatsScope } from './types';

const baseKey = {
  type: 'impact_stats',
};

const impactStatsKeys = {
  all: () => [baseKey],
  item: (parameters: ImpactStatsScope) => [
    { ...baseKey, operation: 'item', parameters },
  ],
} satisfies QueryKeys;

export default impactStatsKeys;
