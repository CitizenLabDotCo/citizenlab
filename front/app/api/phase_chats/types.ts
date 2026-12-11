import { Multiloc } from 'typings';

import { ParticipationMethod } from 'api/phases/types';

import { Keys } from 'utils/cl-react-query/types';

import phaseChatsKeys from './keys';

export type PhaseChatsKeys = Keys<typeof phaseChatsKeys>;

export interface IPhaseChatData {
  id: string;
  type: 'phase_chat';
  attributes: {
    // The chat's first question, until the user renames it.
    name: string;
    updated_at: string;
    // Where the chat is.
    phase_title_multiloc: Multiloc;
    project_title_multiloc: Multiloc;
    // Which Manage view of the phase the chat opens in.
    participation_method: ParticipationMethod;
  };
  relationships: {
    phase: { data: { id: string; type: 'phase' } };
    project: { data: { id: string; type: 'project' } };
  };
}

export interface IPhaseChat {
  data: IPhaseChatData;
}

export interface IPhaseChats {
  data: IPhaseChatData[];
}
