import { QueryKeys } from 'utils/cl-react-query/types';

const baseKey = { type: 'phase_question' };

const phaseQuestionsKeys = {
  all: () => [baseKey],
  lists: () => [{ ...baseKey, operation: 'list' }],
  list: ({ phaseId }: { phaseId: string }) => [
    { ...baseKey, operation: 'list', parameters: { phaseId } },
  ],
  items: () => [{ ...baseKey, operation: 'item' }],
  item: ({ id }: { id: string }) => [
    { ...baseKey, operation: 'item', parameters: { id } },
  ],
} satisfies QueryKeys;

export default phaseQuestionsKeys;
