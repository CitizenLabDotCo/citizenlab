import InlineStatus from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Status & feedback/Inline status',
  component: InlineStatus,
  args: {
    message: 'The answer could not be made. Nothing was changed.',
    action: { label: 'Try again', onPress: () => {} },
  },
} satisfies Meta<typeof InlineStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MessageAndAction: Story = {};

export const ConnectionLost: Story = {
  args: {
    message: 'Could not reach Go Vocal. Check your connection and try again.',
  },
};

export const MessageOnly: Story = {
  args: { action: undefined },
};

export const Undo: Story = {
  args: {
    message: '286 responses deleted',
    action: { label: 'Undo', onPress: () => {} },
  },
};
