import AiLoader from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/AI chat/Loader',
  component: AiLoader,
} satisfies Meta<typeof AiLoader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InText: Story = {};

export const Alone: Story = {
  args: { size: 28 },
};

export const RunningStep: Story = {
  args: { label: 'Answering from 124 ideas…' },
};
