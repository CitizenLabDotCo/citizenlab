import { QueryKeys } from 'utils/cl-react-query/types';

const baseKey = {
  type: 'answer_edit',
};

const ideaAnswersKeys = {
  all: () => [baseKey],
  lists: () => [{ ...baseKey, operation: 'list' }],
  list: ({ ideaId }: { ideaId: string }) => [
    { ...baseKey, operation: 'list', parameters: { ideaId } },
  ],
} satisfies QueryKeys;

export default ideaAnswersKeys;
