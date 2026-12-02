import { QueryKeys } from 'utils/cl-react-query/types';

const baseKey = { type: 'tag_suggestion_run' };

const tagSuggestionRunsKeys = {
  all: () => [baseKey],
  items: () => [{ ...baseKey, operation: 'item' }],
  item: ({ id }: { id?: string }) => [
    { ...baseKey, operation: 'item', parameters: { id } },
  ],
} satisfies QueryKeys;

export default tagSuggestionRunsKeys;
