import { Multiloc } from 'typings';

import { IInputsFilterParams } from 'api/analysis_inputs/types';
import { ParticipationMethod } from 'api/phases/types';

import { Keys } from 'utils/cl-react-query/types';

import phaseChatsKeys from './keys';

export type PhaseChatsKeys = Keys<typeof phaseChatsKeys>;

// A summary made in the AI analysis screen, kept as a chat of its own.
export interface IMovedSummary {
  // Cites inputs as `[<input id>]`, as the AI analysis screen does. Null
  // when the summary was never made.
  summary: string | null;
  generated_at: string | null;
  created_at: string;
  inputs_count: number;
  filters: IInputsFilterParams;
}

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
    // A question or summary made in the AI analysis screen. Every manager of
    // the phase sees it, and no one can change it or ask more in it.
    moved_from_analysis: boolean;
    // Set when the moved chat is a summary; a moved question is read through
    // the chat's questions.
    moved_summary: IMovedSummary | null;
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
