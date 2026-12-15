import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseChatsKeys from './keys';
import { IPhaseChat } from './types';

const restoreChat = (id: string) =>
  fetcher<IPhaseChat>({
    path: `/chats/${id}/restore`,
    action: 'post',
    body: null,
  });

/** Takes back the deletion of a chat. */
const useRestoreChat = () => {
  const queryClient = useQueryClient();

  return useMutation<IPhaseChat, CLErrors, string>({
    mutationFn: restoreChat,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: phaseChatsKeys.lists() }),
  });
};

export default useRestoreChat;
