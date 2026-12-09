import React from 'react';

import PillButton from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Actions/Pill button',
  component: PillButton,
  args: { children: 'Proposed' },
} satisfies Meta<typeof PillButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <PillButton>Proposed</PillButton>
      <PillButton size={22}>Rejected</PillButton>
      <PillButton size={22} isPending>
        Unassigned
      </PillButton>
    </div>
  ),
};
