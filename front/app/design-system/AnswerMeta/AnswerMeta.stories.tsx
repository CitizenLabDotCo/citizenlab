import React from 'react';

import IconButton from '../IconButton';

import AnswerMeta from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/AI chat/Answer meta',
  component: AnswerMeta,
  args: {
    read: 'Read all 124 ideas',
    readTooltip: 'AI reads up to 500 ideas per answer, the most recent ones.',
    time: 'Just now',
    timeTooltip: '7 Dec 2026, 14:32',
    children: (
      <>
        <IconButton icon="copy-16" aria-label="Copy to clipboard" />
        <IconButton icon="rotate-ccw-16" aria-label="Retry" />
        <IconButton
          icon="thumbs-up-16"
          aria-label="Good answer"
          isSelected={false}
        />
        <IconButton
          icon="thumbs-down-16"
          aria-label="Bad answer"
          isSelected={false}
        />
      </>
    ),
  },
  render: (args) => (
    <div style={{ width: 400 }}>
      <AnswerMeta {...args} />
    </div>
  ),
} satisfies Meta<typeof AnswerMeta>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ReadAll: Story = {};

export const ReadPart: Story = {
  args: { read: 'Read 500 of 812 ideas', time: '2 hours ago' },
};
