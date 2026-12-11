import { PickedScope } from './scope';

// The input a citation opened, among the inputs the answer cites.
export interface OpenCitation {
  inputIds: string[];
  index: number;
  // Per input, the words the answer quotes from it.
  quotes: Record<string, string>;
}

// A chat deleted from the panel, until the next action in the chat.
export interface DeletedChat {
  id: string;
  name: string;
}

// The chats a manager keeps open in a phase, and the one on screen. Kept in
// the browser, so the strip looks the same when they come back.
export interface OpenChats {
  visibility: 'closed' | 'open' | 'minimised';
  // Undefined while the chat has no question yet.
  chatId: string | undefined;
  // The open chats, shown as tabs in the strip, the newest last.
  tabs: string[];
  // When the user last saw each open chat: a later answer is new to them.
  seenAt: Record<string, number>;
}

export interface AskAiState extends OpenChats {
  isExpanded: boolean;
  // The scope picked for the next question; null follows the default.
  pickedScope: PickedScope | null;
  citation: OpenCitation | null;
  deletedChat: DeletedChat | null;
}

export type AskAiAction =
  | { type: 'pressAskAi' }
  | { type: 'newChat' }
  | { type: 'close' }
  | { type: 'minimise' }
  | { type: 'toggleExpanded' }
  | { type: 'openChat'; chatId: string }
  | { type: 'pressTab'; chatId: string }
  | { type: 'closeTab'; chatId: string }
  | { type: 'asked'; chatId: string }
  | { type: 'deleted'; chat: DeletedChat }
  | { type: 'restored'; chatId: string }
  | { type: 'pickScope'; scope: PickedScope }
  | {
      type: 'openCitation';
      inputIds: string[];
      inputId: string;
      quotes: Record<string, string>;
    }
  | { type: 'moveCitation'; step: 1 | -1 }
  | { type: 'closeCitation' };

export const initialOpenChats: OpenChats = {
  visibility: 'closed',
  chatId: undefined,
  tabs: [],
  seenAt: {},
};

export const initialAskAiState: AskAiState = {
  ...initialOpenChats,
  isExpanded: false,
  pickedScope: null,
  citation: null,
  deletedChat: null,
};

const withTab = (tabs: string[], chatId: string) =>
  tabs.includes(chatId) ? tabs : [...tabs, chatId];

// The chat on screen goes out of view: what it shows has been seen.
const leave = (state: AskAiState): AskAiState =>
  state.visibility === 'open' && state.chatId
    ? { ...state, seenAt: { ...state.seenAt, [state.chatId]: Date.now() } }
    : state;

// Another chat, in the panel as it is.
const show = (state: AskAiState, chatId: string | undefined): AskAiState => ({
  ...leave(state),
  visibility: 'open',
  chatId,
  pickedScope: null,
  citation: null,
});

const hide = (state: AskAiState): AskAiState => ({
  ...show(state, undefined),
  visibility: 'closed',
  isExpanded: false,
});

const minimise = (state: AskAiState): AskAiState => ({
  ...leave(state),
  visibility: 'minimised',
});

const reduce = (state: AskAiState, action: AskAiAction): AskAiState => {
  switch (action.type) {
    // Ask AI opens the chat as it was left, and minimises an open one.
    case 'pressAskAi':
      return state.visibility === 'open'
        ? minimise(state)
        : { ...state, visibility: 'open' };
    case 'newChat':
      return show(state, undefined);
    // Closing the panel closes its chat's tab; the chat stays in the user's chats.
    case 'close':
      return {
        ...hide(state),
        tabs: state.tabs.filter((id) => id !== state.chatId),
      };
    case 'minimise':
      return minimise(state);
    case 'toggleExpanded':
      return { ...state, isExpanded: !state.isExpanded };
    case 'openChat':
      return {
        ...show(state, action.chatId),
        tabs: withTab(state.tabs, action.chatId),
      };
    // The tab of the chat on screen minimises it, like Ask AI.
    case 'pressTab':
      return state.visibility === 'open' && state.chatId === action.chatId
        ? minimise(state)
        : show(state, action.chatId);
    case 'closeTab': {
      const tabs = state.tabs.filter((id) => id !== action.chatId);
      return state.chatId === action.chatId
        ? { ...hide(state), tabs }
        : { ...state, tabs };
    }
    // After a question, the chat reads the same inputs until another scope is picked.
    case 'asked':
      return {
        ...state,
        chatId: action.chatId,
        pickedScope: null,
        tabs: withTab(state.tabs, action.chatId),
      };
    // The panel goes to a new chat that says what was deleted.
    case 'deleted':
      return {
        ...show({ ...state, chatId: undefined }, undefined),
        tabs: state.tabs.filter((id) => id !== action.chat.id),
        deletedChat: action.chat,
      };
    case 'restored':
      return {
        ...show(state, action.chatId),
        tabs: withTab(state.tabs, action.chatId),
      };
    case 'pickScope':
      return { ...state, pickedScope: action.scope };
    case 'openCitation': {
      const index = action.inputIds.indexOf(action.inputId);
      return index < 0
        ? state
        : {
            ...state,
            citation: {
              inputIds: action.inputIds,
              index,
              quotes: action.quotes,
            },
          };
    }
    case 'moveCitation': {
      if (!state.citation) return state;
      const { inputIds, index } = state.citation;
      const next = index + action.step;
      return next < 0 || next >= inputIds.length
        ? state
        : { ...state, citation: { ...state.citation, index: next } };
    }
    case 'closeCitation':
      return { ...state, citation: null };
  }
};

export const askAiReducer = (
  state: AskAiState,
  action: AskAiAction
): AskAiState => {
  const next = reduce(state, action);
  // "Deleted" and its Undo stay until the next action in the chat.
  return action.type === 'deleted' || next === state
    ? next
    : { ...next, deletedChat: null };
};

/** Whether an open chat has an answer the user has not seen: one made after they last looked. */
export const isUnread = (
  state: OpenChats,
  chatId: string,
  answeredAt: string | null | undefined
) =>
  !!answeredAt &&
  !(state.visibility === 'open' && state.chatId === chatId) &&
  Date.parse(answeredAt) > (state.seenAt[chatId] ?? 0);
