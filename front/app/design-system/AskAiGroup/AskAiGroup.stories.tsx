import React from 'react';

import Menu, { MenuItem } from '../Menu';

import AskAiGroup from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/AI chat/Ask AI group',
  component: AskAiGroup,
  args: {
    label: 'Ask AI',
    onPress: () => {},
    newChatLabel: 'New chat',
    onNewChat: () => {},
    chats: {
      label: 'Your chats',
      menu: (
        <Menu aria-label="Your chats" width={360}>
          <MenuItem description="Collect ideas" count="2 hours ago">
            What do people ask for most?
          </MenuItem>
        </Menu>
      ),
    },
  },
} satisfies Meta<typeof AskAiGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

// Hover or focus it to see New chat and Your chats.
export const Closed: Story = {};

export const Open: Story = {
  args: { isOpen: true },
};

export const NoEarlierChats: Story = {
  args: { chats: undefined },
};

export const Locked: Story = {
  args: {
    isLocked: true,
    disabledReason:
      'AI analysis is not in your plan. Ask your Government Success Manager to add it.',
  },
};

export const Disabled: Story = {
  args: { disabledReason: 'Available once this phase has ideas' },
};
