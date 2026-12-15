import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseChatsKeys from './keys';
import { IPhaseChats, PhaseChatsKeys } from './types';

const fetchPhaseChats = (phaseId: string) =>
  fetcher<IPhaseChats>({
    path: `/phases/${phaseId}/chats`,
    action: 'get',
  });

/**
 * The user's own chats with AI about the inputs of a phase, and the phase's
 * chats moved from AI analysis, the latest first.
 */
const usePhaseChats = (phaseId: string, { enabled = true } = {}) =>
  useQuery<IPhaseChats, CLErrors, IPhaseChats, PhaseChatsKeys>({
    queryKey: phaseChatsKeys.list({ phaseId }),
    queryFn: () => fetchPhaseChats(phaseId),
    enabled,
  });

export default usePhaseChats;
