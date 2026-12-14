import React from 'react';

import DemographicCard, { CATEGORICAL_COLORS, SEQUENTIAL_COLORS } from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Charts/Demographic card',
  component: DemographicCard,
  args: {
    title: 'Primary commute',
    segments: [
      { label: 'Car', share: 0.42, value: '42%', color: CATEGORICAL_COLORS[0] },
      {
        label: 'Bike',
        share: 0.31,
        value: '31%',
        color: CATEGORICAL_COLORS[1],
      },
      {
        label: 'Public transport',
        share: 0.19,
        value: '19%',
        color: CATEGORICAL_COLORS[2],
      },
      {
        label: 'Walking',
        share: 0.08,
        value: '8%',
        color: CATEGORICAL_COLORS[3],
      },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DemographicCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Categorical: Story = {};

// Categories in order run light to dark.
export const Sequential: Story = {
  args: {
    title: 'Age group',
    segments: ['18-24', '25-34', '35-49', '50-64', '65+'].map(
      (label, index) => ({
        label,
        share: [0.12, 0.26, 0.3, 0.2, 0.12][index],
        value: ['12%', '26%', '30%', '20%', '12%'][index],
        color: SEQUENTIAL_COLORS[index],
      })
    ),
  },
};
