import React from 'react';

import IconButton from '../IconButton';

import TagFilterRow from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Tag list/Filter row',
  component: TagFilterRow,
  args: {
    label: 'Culture',
    count: 20,
    onPress: () => {},
  },
  decorators: [
    (Story) => (
      <div style={{ width: 266 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TagFilterRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Group: Story = {
  args: { label: 'All ideas', count: 124, isCurrent: true },
};

export const Tag: Story = {
  args: {
    share: 0.8,
    labelTooltip: 'Made by Auto-tag. Only for analysis',
    filterCheck: {
      isSelected: false,
      onChange: () => {},
      label: 'Add Culture to the filter',
    },
    actions: <IconButton icon="more-horizontal-16" aria-label="Tag actions" />,
  },
};

export const TagWithVisibilityAndSources: Story = {
  args: {
    share: 0.6,
    icon: { name: 'eye-16', label: 'Shown to residents' },
    detail: '12 by people · 30 by AI',
    actions: <IconButton icon="more-horizontal-16" aria-label="Tag actions" />,
  },
};
