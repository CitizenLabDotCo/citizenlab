import { Keys } from 'utils/cl-react-query/types';

import phaseChatsKeys from './keys';

export type PhaseChatsKeys = Keys<typeof phaseChatsKeys>;

export interface IPhaseChatData {
  id: string;
  type: 'phase_chat';
  attributes: {
    // The chat's first question.
    title: string | null;
    updated_at: string;
  };
}

export interface IPhaseChats {
  data: IPhaseChatData[];
}
