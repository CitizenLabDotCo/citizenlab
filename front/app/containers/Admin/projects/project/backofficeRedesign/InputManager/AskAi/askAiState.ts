import { Scope } from './scope';

// The input a citation opened, among the inputs the answer cites.
export interface OpenCitation {
  inputIds: string[];
  index: number;
}

export interface AskAiState {
  visibility: 'closed' | 'open' | 'minimised';
  isExpanded: boolean;
  // Undefined while the chat has no question yet.
  chatId: string | undefined;
  // The scope picked for the next question; null follows the default.
  pickedScope: Scope | null;
  citation: OpenCitation | null;
}

export type AskAiAction =
  | { type: 'toggle' }
  | { type: 'close' }
  | { type: 'minimise' }
  | { type: 'toggleExpanded' }
  | { type: 'openChat'; chatId: string | undefined }
  | { type: 'asked'; chatId: string }
  | { type: 'pickScope'; scope: Scope }
  | { type: 'openCitation'; inputIds: string[]; inputId: string }
  | { type: 'moveCitation'; step: 1 | -1 }
  | { type: 'closeCitation' };

export const initialAskAiState: AskAiState = {
  visibility: 'closed',
  isExpanded: false,
  chatId: undefined,
  pickedScope: null,
  citation: null,
};

// A new chat, in the panel as it is.
const newChat = (state: AskAiState): AskAiState => ({
  ...state,
  chatId: undefined,
  pickedScope: null,
  citation: null,
});

export const askAiReducer = (
  state: AskAiState,
  action: AskAiAction
): AskAiState => {
  switch (action.type) {
    // The button opens a minimised chat again, and closes an open one.
    case 'toggle':
      return state.visibility === 'open'
        ? { ...newChat(state), visibility: 'closed', isExpanded: false }
        : { ...state, visibility: 'open' };
    // A closed chat stays in the user's chats; the panel opens on a new one.
    case 'close':
      return { ...newChat(state), visibility: 'closed', isExpanded: false };
    case 'minimise':
      return { ...state, visibility: 'minimised' };
    case 'toggleExpanded':
      return { ...state, isExpanded: !state.isExpanded };
    case 'openChat':
      return { ...newChat(state), chatId: action.chatId };
    // After a question, the chat reads the same inputs until another scope is picked.
    case 'asked':
      return { ...state, chatId: action.chatId, pickedScope: null };
    case 'pickScope':
      return { ...state, pickedScope: action.scope };
    case 'openCitation': {
      const index = action.inputIds.indexOf(action.inputId);
      return index < 0
        ? state
        : { ...state, citation: { inputIds: action.inputIds, index } };
    }
    case 'moveCitation': {
      if (!state.citation) return state;
      const { inputIds, index } = state.citation;
      const next = index + action.step;
      return next < 0 || next >= inputIds.length
        ? state
        : { ...state, citation: { inputIds, index: next } };
    }
    case 'closeCitation':
      return { ...state, citation: null };
  }
};
