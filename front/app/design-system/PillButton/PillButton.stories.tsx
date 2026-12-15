import React from 'react';

import Menu, { MenuItem, MenuTrigger } from '../Menu';

import PillButton from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Actions/Pill button',
  component: PillButton,
  args: { children: 'Under review' },
} satisfies Meta<typeof PillButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <MenuTrigger>
      <PillButton isPending={args.isPending} size={args.size}>
        {args.children}
      </PillButton>
      <Menu aria-label="Status">
        <MenuItem id="proposed">Proposed</MenuItem>
        <MenuItem id="review">Under review</MenuItem>
        <MenuItem id="accepted">Accepted</MenuItem>
      </Menu>
    </MenuTrigger>
  ),
};

// While the change saves, the spinner takes the chevron's place.
export const Pending: Story = {
  ...Default,
  args: { isPending: true },
};

// A side panel's property rows.
export const Size22: Story = {
  ...Default,
  args: { size: 22 },
};
