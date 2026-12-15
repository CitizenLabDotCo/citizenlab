import React from 'react';

import HeatmapCell from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Charts/Heatmap cell',
  component: HeatmapCell,
  args: {
    count: 304,
    change: '+57%',
    level: 'above',
    'aria-label':
      'Ideas about Cycling get 57% more likes from people who answered Old Town to Place of residence than average.',
    onPress: () => {},
  },
  render: (args) => (
    <div style={{ width: 156 }}>
      <HeatmapCell {...args} />
    </div>
  ),
} satisfies Meta<typeof HeatmapCell>;

export default meta;
type Story = StoryObj<typeof meta>;

// Hovered comes from the pointer.
export const Above: Story = {};

export const Neutral: Story = {
  args: { count: 142, change: '-14%', level: 'neutral' },
};

export const Below: Story = {
  args: { count: 76, change: '-41%', level: 'below' },
};

export const Zero: Story = {
  args: { count: 0, change: undefined, level: 'neutral', onPress: undefined },
};

export const Selected: Story = {
  args: { count: 142, change: '+182%', isSelected: true },
};
