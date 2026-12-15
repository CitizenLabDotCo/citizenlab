import React from 'react';

import ProgressBar from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Feedback/Progress bar',
  component: ProgressBar,
  args: { label: 'Tags: Fully automated · Tagging 124 ideas…', value: 0.3 },
  decorators: [
    (Story) => (
      <div style={{ width: 260 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Values: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <ProgressBar label="Starting…" value={0} />
      <ProgressBar label="Halfway" value={0.5} />
      <ProgressBar label="Done" value={1} />
    </div>
  ),
};
