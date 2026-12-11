import { QueryKeys } from 'utils/cl-react-query/types';

const baseKey = { type: 'input_review_item' };

const inputReviewItemsKeys = {
  all: () => [baseKey],
  lists: () => [{ ...baseKey, operation: 'list' }],
  list: ({ phaseId }: { phaseId: string }) => [
    { ...baseKey, operation: 'list', parameters: { phaseId } },
  ],
} satisfies QueryKeys;

export default inputReviewItemsKeys;
