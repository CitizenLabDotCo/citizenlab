import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseChatsKeys from './keys';
import { IPhaseChats, PhaseChatsKeys } from './types';

const fetchChats = () =>
  fetcher<IPhaseChats>({
    path: '/chats',
    action: 'get',
  });

/** The user's own chats with AI in every phase they manage, the latest first. */
const useChats = ({ enabled = true } = {}) =>
  useQuery<IPhaseChats, CLErrors, IPhaseChats, PhaseChatsKeys>({
    queryKey: phaseChatsKeys.list({}),
    queryFn: fetchChats,
    enabled,
  });

export default useChats;
