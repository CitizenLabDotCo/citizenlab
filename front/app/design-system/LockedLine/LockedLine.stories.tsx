import LockedLine from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Status & feedback/Locked line',
  component: LockedLine,
  args: {
    children:
      'Asking questions is not in your plan. Ask your Government Success Manager to add it.',
  },
} satisfies Meta<typeof LockedLine>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InTheComposer: Story = {};
