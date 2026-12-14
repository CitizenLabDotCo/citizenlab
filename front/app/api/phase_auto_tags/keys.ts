import { QueryKeys } from 'utils/cl-react-query/types';

import { IPhaseAutoTagsParams } from './types';

const baseKey = { type: 'auto_tag' };

const phaseAutoTagsKeys = {
  all: () => [baseKey],
  lists: () => [{ ...baseKey, operation: 'list' }],
  list: (parameters: IPhaseAutoTagsParams) => [
    { ...baseKey, operation: 'list', parameters },
  ],
} satisfies QueryKeys;

export default phaseAutoTagsKeys;
