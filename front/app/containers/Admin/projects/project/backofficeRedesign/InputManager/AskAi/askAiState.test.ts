import {
  askAiReducer,
  AskAiState,
  initialAskAiState,
  isUnread,
} from './askAiState';

const open: AskAiState = { ...initialAskAiState, visibility: 'open' };
const withChat: AskAiState = {
  ...open,
  chatId: 'chat-1',
  tabs: ['chat-1'],
};

describe('askAiReducer', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-08T10:00:00Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('minimises an open chat with Ask AI and opens it again as it was', () => {
    const state: AskAiState = {
      ...withChat,
      isExpanded: true,
      citation: { inputIds: ['a', 'b'], index: 1, quotes: {} },
    };

    const minimised = askAiReducer(state, { type: 'pressAskAi' });
    expect(minimised.visibility).toBe('minimised');

    const reopened = askAiReducer(minimised, { type: 'pressAskAi' });
    expect(reopened).toMatchObject({
      visibility: 'open',
      chatId: 'chat-1',
      isExpanded: true,
      citation: state.citation,
    });
  });

  it('adds a tab for a chat once its first question is asked, the newest last', () => {
    const asked = askAiReducer(
      { ...open, tabs: ['chat-0'] },
      { type: 'asked', chatId: 'chat-1' }
    );
    expect(asked.tabs).toEqual(['chat-0', 'chat-1']);

    const followUp = askAiReducer(asked, { type: 'asked', chatId: 'chat-1' });
    expect(followUp.tabs).toEqual(['chat-0', 'chat-1']);
  });

  it('starts a new chat in the panel without closing the tabs', () => {
    expect(askAiReducer(withChat, { type: 'newChat' })).toMatchObject({
      visibility: 'open',
      chatId: undefined,
      tabs: ['chat-1'],
    });
  });

  it('minimises the chat on screen from its tab, and opens another tab', () => {
    const state: AskAiState = { ...withChat, tabs: ['chat-1', 'chat-2'] };

    expect(
      askAiReducer(state, { type: 'pressTab', chatId: 'chat-1' }).visibility
    ).toBe('minimised');
    expect(
      askAiReducer(state, { type: 'pressTab', chatId: 'chat-2' })
    ).toMatchObject({ visibility: 'open', chatId: 'chat-2' });
  });

  it('closes the panel with the tab of the chat on screen, not with another tab', () => {
    const state: AskAiState = { ...withChat, tabs: ['chat-1', 'chat-2'] };

    expect(
      askAiReducer(state, { type: 'closeTab', chatId: 'chat-2' })
    ).toMatchObject({ visibility: 'open', chatId: 'chat-1', tabs: ['chat-1'] });
    expect(
      askAiReducer(state, { type: 'closeTab', chatId: 'chat-1' })
    ).toMatchObject({
      visibility: 'closed',
      chatId: undefined,
      tabs: ['chat-2'],
    });
    expect(askAiReducer(state, { type: 'close' })).toMatchObject({
      visibility: 'closed',
      tabs: ['chat-2'],
    });
  });

  it('opens a chat from Your chats as a tab', () => {
    expect(
      askAiReducer(withChat, { type: 'openChat', chatId: 'chat-3' })
    ).toMatchObject({ chatId: 'chat-3', tabs: ['chat-1', 'chat-3'] });
  });

  it('closes a deleted chat for good and shows a new chat', () => {
    const deleted = askAiReducer(withChat, {
      type: 'deleted',
      chatId: 'chat-1',
    });

    expect(deleted).toMatchObject({
      visibility: 'open',
      chatId: undefined,
      tabs: [],
    });
  });

  it('keeps a minimised panel minimised when its chat is deleted', () => {
    const minimised = askAiReducer(withChat, { type: 'minimise' });

    expect(
      askAiReducer(minimised, { type: 'deleted', chatId: 'chat-1' })
    ).toMatchObject({ visibility: 'minimised', chatId: undefined, tabs: [] });
  });

  it('keeps the chat on screen when another chat is deleted', () => {
    const state: AskAiState = { ...withChat, tabs: ['chat-1', 'chat-2'] };

    expect(
      askAiReducer(state, { type: 'deleted', chatId: 'chat-2' })
    ).toMatchObject({ visibility: 'open', chatId: 'chat-1', tabs: ['chat-1'] });
  });

  it('notes when the user last saw a chat as it leaves the screen', () => {
    const minimised = askAiReducer(withChat, { type: 'minimise' });
    expect(minimised.seenAt).toEqual({ 'chat-1': Date.now() });
  });

  it('forgets a picked scope once the question is asked, so follow-ups keep the chat inputs', () => {
    const picked = askAiReducer(open, {
      type: 'pickScope',
      scope: { scope: 'all', selectedIds: [] },
    });
    expect(picked.pickedScope).toEqual({ scope: 'all', selectedIds: [] });

    const asked = askAiReducer(picked, { type: 'asked', chatId: 'chat-1' });
    expect(asked).toMatchObject({ chatId: 'chat-1', pickedScope: null });
  });

  it('switches chats with a fresh scope and no opened input', () => {
    const state: AskAiState = {
      ...withChat,
      pickedScope: { scope: 'selected', selectedIds: ['a'] },
      citation: { inputIds: ['a'], index: 0, quotes: {} },
    };

    expect(
      askAiReducer(state, { type: 'openChat', chatId: 'chat-2' })
    ).toMatchObject({ chatId: 'chat-2', pickedScope: null, citation: null });
  });

  it('opens a cited input and steps through the inputs the answer cites', () => {
    const quotes = { b: 'safer crossings' };
    const opened = askAiReducer(open, {
      type: 'openCitation',
      inputIds: ['a', 'b', 'c'],
      inputId: 'b',
      quotes,
    });
    expect(opened.citation).toEqual({
      inputIds: ['a', 'b', 'c'],
      index: 1,
      quotes,
    });

    const next = askAiReducer(opened, { type: 'moveCitation', step: 1 });
    expect(next.citation?.index).toBe(2);
    expect(askAiReducer(next, { type: 'moveCitation', step: 1 })).toBe(next);

    expect(askAiReducer(next, { type: 'closeCitation' }).citation).toBeNull();
  });

  it('ignores a citation of an input the answer does not cite', () => {
    expect(
      askAiReducer(open, {
        type: 'openCitation',
        inputIds: ['a'],
        inputId: 'x',
        quotes: {},
      })
    ).toBe(open);
  });
});

describe('isUnread', () => {
  const seenAt = { 'chat-1': Date.parse('2026-12-08T10:00:00Z') };

  it('marks an answer made after the user last saw the chat', () => {
    const state = { ...initialAskAiState, tabs: ['chat-1'], seenAt };

    expect(isUnread(state, 'chat-1', '2026-12-08T10:05:00Z')).toBe(true);
    expect(isUnread(state, 'chat-1', '2026-12-08T09:55:00Z')).toBe(false);
    expect(isUnread(state, 'chat-1', null)).toBe(false);
  });

  it('never marks the chat on screen', () => {
    const state = { ...withChat, seenAt };

    expect(isUnread(state, 'chat-1', '2026-12-08T10:05:00Z')).toBe(false);
  });
});
