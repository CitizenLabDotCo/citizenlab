import { QueryKeys } from 'utils/cl-react-query/types';

const baseKey = { type: 'phase_chat' };

const phaseChatsKeys = {
  all: () => [baseKey],
  lists: () => [{ ...baseKey, operation: 'list' }],
  // Without a phase: the user's chats in every phase they manage.
  list: ({ phaseId }: { phaseId?: string }) => [
    { ...baseKey, operation: 'list', parameters: { phaseId } },
  ],
} satisfies QueryKeys;

export default phaseChatsKeys;
