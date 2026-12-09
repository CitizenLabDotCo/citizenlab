import { QueryKeys } from 'utils/cl-react-query/types';

const baseKey = { type: 'phase_comments_summary' };

const phaseCommentsSummariesKeys = {
  all: () => [baseKey],
  item: ({ phaseId, inputId }: { phaseId: string; inputId: string }) => [
    { ...baseKey, operation: 'item', parameters: { phaseId, inputId } },
  ],
} satisfies QueryKeys;

export default phaseCommentsSummariesKeys;
