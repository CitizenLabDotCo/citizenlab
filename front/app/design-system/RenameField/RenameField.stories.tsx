import RenameField from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/AI chat/Rename field',
  component: RenameField,
  args: {
    'aria-label': 'Chat name',
    defaultValue: 'What do people ask for most?',
    maxLength: 80,
    onSave: () => {},
    onCancel: () => {},
  },
} satisfies Meta<typeof RenameField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
