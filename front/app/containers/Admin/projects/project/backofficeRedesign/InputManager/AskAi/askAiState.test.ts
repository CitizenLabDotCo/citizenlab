import { askAiReducer, AskAiState, initialAskAiState } from './askAiState';

const open: AskAiState = { ...initialAskAiState, visibility: 'open' };

describe('askAiReducer', () => {
  it('opens and closes with the button, starting a new chat each time it closes', () => {
    const asked = askAiReducer(open, { type: 'asked', chatId: 'chat-1' });
    const closed = askAiReducer(asked, { type: 'toggle' });

    expect(closed).toEqual(initialAskAiState);
    expect(askAiReducer(closed, { type: 'toggle' })).toEqual(open);
  });

  it('keeps the chat, the size and the opened input when minimised', () => {
    const state: AskAiState = {
      ...open,
      isExpanded: true,
      chatId: 'chat-1',
      citation: { inputIds: ['a', 'b'], index: 1 },
    };

    const minimised = askAiReducer(state, { type: 'minimise' });
    expect(minimised.visibility).toBe('minimised');
    expect(askAiReducer(minimised, { type: 'toggle' })).toEqual(state);
  });

  it('forgets a picked scope once the question is asked, so follow-ups keep the chat inputs', () => {
    const picked = askAiReducer(open, { type: 'pickScope', scope: 'all' });
    expect(picked.pickedScope).toBe('all');

    const asked = askAiReducer(picked, { type: 'asked', chatId: 'chat-1' });
    expect(asked).toMatchObject({ chatId: 'chat-1', pickedScope: null });
  });

  it('switches chats with a fresh scope and no opened input', () => {
    const state: AskAiState = {
      ...open,
      chatId: 'chat-1',
      pickedScope: 'selected',
      citation: { inputIds: ['a'], index: 0 },
    };

    expect(
      askAiReducer(state, { type: 'openChat', chatId: 'chat-2' })
    ).toMatchObject({ chatId: 'chat-2', pickedScope: null, citation: null });
    expect(
      askAiReducer(state, { type: 'openChat', chatId: undefined }).chatId
    ).toBeUndefined();
  });

  it('opens a cited input and steps through the inputs the answer cites', () => {
    const opened = askAiReducer(open, {
      type: 'openCitation',
      inputIds: ['a', 'b', 'c'],
      inputId: 'b',
    });
    expect(opened.citation).toEqual({ inputIds: ['a', 'b', 'c'], index: 1 });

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
      })
    ).toBe(open);
  });
});
