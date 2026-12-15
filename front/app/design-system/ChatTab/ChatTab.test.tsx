import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import ChatTab from '.';

describe('ChatTab', () => {
  it('opens and closes its chat', async () => {
    const onPress = jest.fn();
    const onClose = jest.fn();
    render(
      <ChatTab
        title="Trees"
        onPress={onPress}
        closeLabel="Close. The chat stays in your chats"
        onClose={onClose}
        isCurrent
      />
    );

    const tab = screen.getByRole('button', { name: 'Trees' });
    expect(tab).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(tab);
    expect(onPress).toHaveBeenCalled();

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Close. The chat stays in your chats',
      })
    );
    expect(onClose).toHaveBeenCalled();
  });

  it('says when an answer is coming, and when a new one came', () => {
    const { rerender } = render(
      <ChatTab
        title="Trees"
        onPress={jest.fn()}
        closeLabel="Close"
        onClose={jest.fn()}
        busyLabel="Answering"
      />
    );
    expect(screen.getByRole('img', { name: 'Answering' })).toBeInTheDocument();

    rerender(
      <ChatTab
        title="Trees"
        onPress={jest.fn()}
        closeLabel="Close"
        onClose={jest.fn()}
        unreadLabel="New answer"
      />
    );
    expect(screen.getByRole('img', { name: 'New answer' })).toBeInTheDocument();
  });
});
