import React, { useState } from 'react';

import { InCardContext } from '../Field';

import RadioGroup, { Radio } from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Forms/Radio group',
  component: RadioGroup,
  args: { label: 'Who can take part', children: null },
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: function Render() {
    const [value, setValue] = useState('everyone');
    return (
      <RadioGroup label="Who can take part" value={value} onChange={setValue}>
        <Radio value="everyone">Everyone</Radio>
        <Radio value="registered">Registered residents</Radio>
        <Radio value="groups">Selected groups</Radio>
      </RadioGroup>
    );
  },
};

export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 48 }}>
      <RadioGroup label="Default" value="yes">
        <Radio value="yes">Everyone</Radio>
        <Radio value="no">Everyone</Radio>
      </RadioGroup>
      <RadioGroup label="Disabled" value="yes">
        <Radio value="yes" isDisabled>
          Everyone
        </Radio>
        <Radio value="no" isDisabled>
          Everyone
        </Radio>
      </RadioGroup>
    </div>
  ),
};

// Budgeting looks disabled but stays focusable: Tab and the arrow keys reach it and
// the tooltip says why; clicking it, Space or arrowing onto it keeps the choice.
export const DisabledWithReason: Story = {
  render: function Render() {
    const [value, setValue] = useState('single');
    return (
      <RadioGroup label="Voting method" value={value} onChange={setValue}>
        <Radio value="single">Single vote</Radio>
        <Radio value="budgeting" disabledReason="Budgeting needs the add-on">
          Budgeting
        </Radio>
        <Radio value="multiple">Multiple votes</Radio>
      </RadioGroup>
    );
  },
};

// No visible label: a heading above already names the choice.
export const AriaLabelOnly: Story = {
  render: function Render() {
    const [value, setValue] = useState('single');
    return (
      <RadioGroup aria-label="Voting method" value={value} onChange={setValue}>
        <Radio value="single">Single vote</Radio>
        <Radio value="multiple">Multiple votes</Radio>
      </RadioGroup>
    );
  },
};

// Inside a setting card the labels are 12/16.
export const InCard: Story = {
  render: function Render() {
    const [value, setValue] = useState('unlimited');
    return (
      <InCardContext.Provider value>
        <RadioGroup
          aria-label="Number of likes per participant"
          orientation="horizontal"
          value={value}
          onChange={setValue}
        >
          <Radio value="unlimited">Unlimited</Radio>
          <Radio value="limited">Limited</Radio>
        </RadioGroup>
      </InCardContext.Provider>
    );
  },
};

// Auto-tag's methods: a bordered list of rows, each with a description.
export const Rows: Story = {
  render: function Render() {
    const [value, setValue] = useState('automated');
    return (
      <RadioGroup
        aria-label="How do you want to tag?"
        variant="rows"
        value={value}
        onChange={setValue}
      >
        <Radio
          value="automated"
          description="The computer automatically detects tags and assigns them to your ideas."
        >
          Tags: Fully automated
        </Radio>
        <Radio
          value="label"
          description="You create the tags, the computer assigns the ideas"
        >
          Tags: By label
        </Radio>
        <Radio
          value="language"
          description="Detect the language of each idea"
          disabledReason="Not in your plan"
        >
          Language
        </Radio>
      </RadioGroup>
    );
  },
};

// Body 14/20 labels side by side, as in a form dialog.
export const Large: Story = {
  render: function Render() {
    const [value, setValue] = useState('all');
    return (
      <RadioGroup
        aria-label="What ideas do you want to tag?"
        orientation="horizontal"
        size="large"
        value={value}
        onChange={setValue}
      >
        <Radio value="all">All ideas (124)</Radio>
        <Radio value="filtered" isDisabled>
          No active filters
        </Radio>
      </RadioGroup>
    );
  },
};
