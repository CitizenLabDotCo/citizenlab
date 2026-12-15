import { useMutation, useQueryClient } from '@tanstack/react-query';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseChatsKeys from './keys';

const deleteChat = (id: string) =>
  fetcher({
    path: `/chats/${id}`,
    action: 'delete',
  });

interface Options {
  // Runs even when the caller unmounted during the request, unlike the
  // onSuccess passed to mutate.
  onDeleted?: (chatId: string) => void;
}

/** Deletes a chat for good. */
const useDeleteChat = ({ onDeleted }: Options = {}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteChat,
    onSuccess: (_data, chatId) => {
      onDeleted?.(chatId);
      return queryClient.invalidateQueries({
        queryKey: phaseChatsKeys.lists(),
      });
    },
  });
};

export default useDeleteChat;
