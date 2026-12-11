import React, { useState } from 'react';

import { ListBoxOption } from '../../ListBox';
import { Key } from '../../types';


import MultiSelect from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Pending/Multi select',
  component: MultiSelect,
} satisfies Meta<typeof MultiSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

const answers = ['Yes', 'No', 'Not sure'];

const Example = () => {
  const [value, setValue] = useState<Key[]>(['Yes']);
  return (
    <div style={{ width: 240 }}>
      <MultiSelect
        label="Answers"
        size={32}
        value={value}
        onChange={setValue}
        placeholder="Choose answers"
      >
        {answers.map((answer) => (
          <ListBoxOption key={answer} id={answer}>
            {answer}
          </ListBoxOption>
        ))}
      </MultiSelect>
    </div>
  );
};

export const Default: Story = {
  args: { label: 'Answers', value: [], onChange: () => {}, children: null },
  render: () => <Example />,
};
