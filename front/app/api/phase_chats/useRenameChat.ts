import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseChatsKeys from './keys';
import { IPhaseChat } from './types';

interface RenameChat {
  id: string;
  name: string;
}

const renameChat = ({ id, name }: RenameChat) =>
  fetcher<IPhaseChat>({
    path: `/chats/${id}`,
    action: 'patch',
    body: { chat: { name } },
  });

const useRenameChat = () => {
  const queryClient = useQueryClient();

  return useMutation<IPhaseChat, CLErrors, RenameChat>({
    mutationFn: renameChat,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: phaseChatsKeys.lists() }),
  });
};

export default useRenameChat;
