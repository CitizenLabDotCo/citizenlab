import React from 'react';

import FindingTile from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Charts/Finding tile',
  component: FindingTile,
  args: {
    children:
      'Ideas about Public space get 182% more likes from people who answered Somewhere else to Place of residence than average.',
    basis: 'Based on 142 likes',
    onPress: () => {},
    summarizeLabel: 'Summarize in the chat',
    onSummarize: () => {},
  },
  render: (args) => (
    <div style={{ width: 240 }}>
      <FindingTile {...args} />
    </div>
  ),
} satisfies Meta<typeof FindingTile>;

export default meta;
type Story = StoryObj<typeof meta>;

// Hovered comes from the pointer.
export const Default: Story = {};

export const Summarizing: Story = {
  args: { isSummarizing: true },
};

export const SummarizeLocked: Story = {
  args: {
    summarizeDisabledReason:
      'Asking questions is not in your plan. Ask your Government Success Manager to add it.',
  },
};
