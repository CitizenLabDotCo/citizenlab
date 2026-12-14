import { QueryKeys } from 'utils/cl-react-query/types';

const baseKey = { type: 'report_edit' };

const reportEditsKeys = {
  all: () => [baseKey],
  lists: () => [{ ...baseKey, operation: 'list' }],
  list: ({ reportId }: { reportId: string }) => [
    {
      ...baseKey,
      operation: 'list',
      parameters: { reportId },
    },
  ],
} satisfies QueryKeys;

export default reportEditsKeys;
