import { QueryKeys } from 'utils/cl-react-query/types';

const baseKey = { type: 'auto_tag_run' };

const autoTagRunsKeys = {
  all: () => [baseKey],
  items: () => [{ ...baseKey, operation: 'item' }],
  item: ({ phaseId }: { phaseId: string }) => [
    { ...baseKey, operation: 'item', parameters: { phaseId } },
  ],
} satisfies QueryKeys;

export default autoTagRunsKeys;
