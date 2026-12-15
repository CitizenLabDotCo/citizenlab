import React from 'react';

import ChatTab from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/AI chat/Chat tab',
  component: ChatTab,
  args: {
    title: 'What do people ask for most?',
    onPress: () => {},
    closeLabel: 'Close. The chat stays in your chats',
    onClose: () => {},
  },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', width: 480 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ChatTab>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Short: Story = {
  args: { title: 'Trees' },
};

export const Current: Story = {
  args: { isCurrent: true },
};

export const Busy: Story = {
  args: { busyLabel: 'Answering' },
};

export const Unread: Story = {
  args: { title: 'Trees', unreadLabel: 'New answer' },
};

// Tabs share the strip: a long title fades out instead of ending in "…".
export const Long: Story = {
  args: {
    title:
      'Which neighbourhoods ask most for safer crossings near the schools?',
  },
};
