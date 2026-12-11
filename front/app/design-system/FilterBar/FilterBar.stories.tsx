import React from 'react';

import FilterBar, { FilterChip } from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Data display/Filter bar',
  component: FilterBar,
  args: {
    onClear: () => {},
  },
} satisfies Meta<typeof FilterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <div style={{ width: 1020 }}>
      <FilterBar onClear={args.onClear}>
        <FilterChip
          label="Auto tags"
          icon="tag-16"
          operator="is"
          value="Cycling"
          onRemove={() => {}}
        />
        <FilterChip label="New comments" onRemove={() => {}} />
      </FilterBar>
    </div>
  ),
};

export const Chips: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <FilterChip
        label="Status"
        icon="circle-check-16"
        operator="is"
        value="Proposed, Under consideration"
        onRemove={() => {}}
      />
      <FilterChip
        label="Tags"
        icon="tag-16"
        operator="is"
        value="A very long tag name that cuts off at the maximum width"
        onRemove={() => {}}
      />
    </div>
  ),
};
