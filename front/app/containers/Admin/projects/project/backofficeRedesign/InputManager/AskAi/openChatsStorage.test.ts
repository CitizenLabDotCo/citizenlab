import { initialOpenChats } from './askAiState';
import { openChatIn, readOpenChats, writeOpenChats } from './openChatsStorage';

describe('openChatsStorage', () => {
  beforeEach(() => window.localStorage.clear());

  it('keeps the open chats per user and per phase', () => {
    writeOpenChats('user-1', 'phase-1', {
      visibility: 'minimised',
      chatId: 'chat-1',
      tabs: ['chat-1'],
      seenAt: { 'chat-1': 5, 'chat-gone': 3 },
    });

    expect(readOpenChats('user-1', 'phase-1')).toEqual({
      visibility: 'minimised',
      chatId: 'chat-1',
      tabs: ['chat-1'],
      seenAt: { 'chat-1': 5 },
    });
    expect(readOpenChats('user-2', 'phase-1')).toEqual(initialOpenChats);
    expect(readOpenChats('user-1', 'phase-2')).toEqual(initialOpenChats);
  });

  it('starts with no open chats without a user or with unreadable storage', () => {
    expect(readOpenChats(undefined, 'phase-1')).toEqual(initialOpenChats);

    window.localStorage.setItem('gv-ask-ai-chats:user-1:phase-1', '{broken');
    expect(readOpenChats('user-1', 'phase-1')).toEqual(initialOpenChats);

    window.localStorage.setItem(
      'gv-ask-ai-chats:user-1:phase-1',
      JSON.stringify({ visibility: 'wide', tabs: [1], seenAt: { a: 'x' } })
    );
    expect(readOpenChats('user-1', 'phase-1')).toEqual(initialOpenChats);
  });

  it('opens a chat in another phase, for when the user gets there', () => {
    writeOpenChats('user-1', 'phase-2', {
      ...initialOpenChats,
      tabs: ['chat-1'],
    });
    openChatIn('user-1', 'phase-2', 'chat-2');

    expect(readOpenChats('user-1', 'phase-2')).toMatchObject({
      visibility: 'open',
      chatId: 'chat-2',
      tabs: ['chat-1', 'chat-2'],
    });
  });
});
