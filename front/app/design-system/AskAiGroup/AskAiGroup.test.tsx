import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import Menu, { MenuItem } from '../Menu';

import AskAiGroup from '.';

const chats = {
  label: 'Your chats',
  menu: (
    <Menu aria-label="Your chats">
      <MenuItem>Who took part?</MenuItem>
    </Menu>
  ),
};

describe('AskAiGroup', () => {
  it('opens the chat, starts a new one and lists the earlier ones', async () => {
    const onPress = jest.fn();
    const onNewChat = jest.fn();
    render(
      <AskAiGroup
        label="Ask AI"
        onPress={onPress}
        newChatLabel="New chat"
        onNewChat={onNewChat}
        chats={chats}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Ask AI' }));
    expect(onPress).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'New chat' }));
    expect(onNewChat).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Your chats' }));
    expect(
      screen.getByRole('menuitem', { name: 'Who took part?' })
    ).toBeInTheDocument();
  });

  it('has no clock without earlier chats', () => {
    render(
      <AskAiGroup
        label="Ask AI"
        onPress={jest.fn()}
        newChatLabel="New chat"
        onNewChat={jest.fn()}
      />
    );

    expect(
      screen.queryByRole('button', { name: 'Your chats' })
    ).not.toBeInTheDocument();
  });

  it('does not open while disabled, and has no new chat or clock', async () => {
    const onPress = jest.fn();
    render(
      <AskAiGroup
        label="Ask AI"
        onPress={onPress}
        newChatLabel="New chat"
        onNewChat={jest.fn()}
        chats={chats}
        disabledReason="AI analysis is not in your plan."
        isLocked
      />
    );

    const ask = screen.getByRole('button', { name: 'Ask AI' });
    expect(ask).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(ask);
    expect(onPress).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('button', { name: 'New chat' })
    ).not.toBeInTheDocument();
  });
});
