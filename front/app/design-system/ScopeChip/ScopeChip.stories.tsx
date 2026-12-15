import React from 'react';

import Menu, { MenuItem, MenuTrigger } from '../Menu';

import ScopeChip from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/AI chat/Scope chip',
  component: ScopeChip,
  args: { value: '124 ideas', phase: 'Collect ideas' },
  decorators: [
    (Story) => (
      <MenuTrigger>
        <Story />
        <Menu aria-label="Change what AI reads">
          <MenuItem id="selected">Selected ideas</MenuItem>
          <MenuItem id="list">Ideas in the list</MenuItem>
          <MenuItem id="all">All ideas</MenuItem>
        </Menu>
      </MenuTrigger>
    ),
  ],
} satisfies Meta<typeof ScopeChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = {};

export const Filtered: Story = {
  args: { value: '18 of 124 ideas' },
};

export const Selected: Story = {
  args: { value: '3 selected ideas' },
};

export const Zero: Story = {
  args: { value: '0 of 124 ideas' },
};

export const Survey: Story = {
  args: { value: '86 responses', phase: 'Neighbourhood survey' },
};
