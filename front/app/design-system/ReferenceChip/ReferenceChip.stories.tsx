import ReferenceChip from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/AI chat/Reference chip',
  component: ReferenceChip,
  args: {
    children: 2,
    'aria-label': 'Open source 2',
    tooltip: 'Widen the pavement on Riverside Park',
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
