import ComposerNote from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/AI chat/Composer note',
  component: ComposerNote,
  args: {
    children:
      'No ideas to read. Clear the filters to ask about the whole phase.',
  },
} satisfies Meta<typeof ComposerNote>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NothingToRead: Story = {};

export const TooMany: Story = {
  args: {
    children:
      'Too many ideas to read at once. Filter the list or tick fewer ideas.',
  },
};
