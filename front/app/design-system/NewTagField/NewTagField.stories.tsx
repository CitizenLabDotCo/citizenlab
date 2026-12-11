import NewTagField from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Tag list/New tag field',
  component: NewTagField,
  args: {
    label: 'Add tag',
    value: '',
    onChange: () => {},
    onAdd: () => {},
  },
} satisfies Meta<typeof NewTagField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Invalid: Story = {
  args: {
    value: 'Culture',
    errorMessage: 'A tag with this name already exists',
  },
};
