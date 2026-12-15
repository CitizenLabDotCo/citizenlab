import { useMutation, useQueryClient } from '@tanstack/react-query';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseChatsKeys from './keys';

const deleteChat = (id: string) =>
  fetcher({
    path: `/chats/${id}`,
    action: 'delete',
  });

/** Deletes a chat. It can be restored for a while (see useRestoreChat). */
const useDeleteChat = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteChat,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: phaseChatsKeys.lists() }),
  });
};

export default useDeleteChat;
