import React from 'react';

import ReferenceChip, { ReferencePreview } from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/AI chat/Reference chip',
  component: ReferenceChip,
  args: {
    children: 2,
    'aria-label': 'Open source 2',
    preview: (
      <ReferencePreview
        title="Widen the pavement on Riverside Park"
        meta="Luc V. · 94 likes · Online"
        passage="With prams, wheelchairs and shop terraces there is simply not enough room."
      />
    ),
    openLabel: 'Open',
    onPress: () => {},
  },
} satisfies Meta<typeof ReferenceChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Current: Story = {
  args: { isCurrent: true },
};

export const Deleted: Story = {
  args: { deletedReason: 'This idea was deleted' },
};
