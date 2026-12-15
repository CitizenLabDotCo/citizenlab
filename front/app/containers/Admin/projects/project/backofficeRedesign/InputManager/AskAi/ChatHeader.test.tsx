import React from 'react';

import { IPhaseChatData } from 'api/phase_chats/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import { initialAskAiState } from './askAiState';
import ChatHeader from './ChatHeader';
import { AskAi } from './useAskAi';

const mockDeleteChat = jest.fn();
let mockOnDeleted: ((chatId: string) => void) | undefined;

jest.mock(
  'api/phase_chats/useDeleteChat',
  () =>
    ({ onDeleted }: { onDeleted?: (chatId: string) => void }) => {
      mockOnDeleted = onDeleted;
      return { mutate: mockDeleteChat, isPending: false };
    }
);
jest.mock('api/phase_chats/useRenameChat', () => () => ({ mutate: jest.fn() }));

const chat: IPhaseChatData = {
  id: 'chat-1',
  type: 'phase_chat',
  attributes: {
    name: 'Trees',
    updated_at: '2026-12-15T10:00:00Z',
    phase_title_multiloc: { en: 'Ideas' },
    project_title_multiloc: { en: 'Parks' },
    participation_method: 'ideation',
    moved_from_analysis: false,
    moved_summary: null,
  },
  relationships: {
    phase: { data: { id: 'phase-1', type: 'phase' } },
    project: { data: { id: 'project-1', type: 'project' } },
  },
};

const renderHeader = (shown: IPhaseChatData = chat) => {
  const dispatch = jest.fn();
  const askAi: AskAi = {
    state: { ...initialAskAiState, visibility: 'open', chatId: chat.id },
    dispatch,
    width: 400,
    setWidth: jest.fn(),
    userId: 'user-1',
  };

  render(<ChatHeader askAi={askAi} chat={shown} />);
  return { dispatch };
};

const pressDeleteChat = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: 'Chat options' }));
  await user.click(screen.getByRole('menuitem', { name: 'Delete chat' }));
};

describe('ChatHeader', () => {
  beforeEach(() => {
    mockDeleteChat.mockReset();
  });

  it('deletes a chat for good once the delete is confirmed', async () => {
    const user = userEvent.setup();
    // As TanStack does: the hook's callback first, then the call's.
    mockDeleteChat.mockImplementation((id, { onSuccess }) => {
      mockOnDeleted?.(id);
      onSuccess();
    });
    const { dispatch } = renderHeader();

    await pressDeleteChat(user);
    expect(mockDeleteChat).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'This cannot be undone.'
    );

    await user.click(screen.getByRole('button', { name: 'Delete chat' }));

    expect(mockDeleteChat).toHaveBeenCalledTimes(1);
    expect(mockDeleteChat.mock.calls[0][0]).toBe('chat-1');
    expect(dispatch).toHaveBeenCalledWith({
      type: 'deleted',
      chatId: 'chat-1',
    });
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('keeps the chat when the delete is cancelled', async () => {
    const user = userEvent.setup();
    const { dispatch } = renderHeader();

    await pressDeleteChat(user);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(mockDeleteChat).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('labels a chat moved from AI analysis and offers no rename or delete', () => {
    renderHeader({
      ...chat,
      attributes: { ...chat.attributes, moved_from_analysis: true },
    });

    expect(screen.getByRole('heading', { name: 'Trees' })).toBeInTheDocument();
    expect(screen.getByText('Moved from AI analysis')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Chat options' })
    ).not.toBeInTheDocument();
  });

  it('names a moved summary Summary, whatever the server calls it', () => {
    renderHeader({
      ...chat,
      attributes: {
        ...chat.attributes,
        name: 'Summary (server)',
        moved_from_analysis: true,
        moved_summary: {
          summary: 'People want trees.',
          generated_at: '2026-03-02T10:00:00Z',
          created_at: '2026-03-02T09:00:00Z',
          inputs_count: 12,
          filters: {},
        },
      },
    });

    expect(
      screen.getByRole('heading', { name: 'Summary' })
    ).toBeInTheDocument();
  });

  it('resets the chat from the hook, so a delete still counts if the header is gone by then', () => {
    const { dispatch } = renderHeader();

    mockOnDeleted?.('chat-1');

    expect(dispatch).toHaveBeenCalledWith({
      type: 'deleted',
      chatId: 'chat-1',
    });
  });
});
