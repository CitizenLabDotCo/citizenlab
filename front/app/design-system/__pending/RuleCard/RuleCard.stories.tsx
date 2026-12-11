import React, { useState } from 'react';

import Menu, { MenuItem } from '../../Menu';

import RuleCard from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Pending/Rule card',
  component: RuleCard,
  decorators: [
    (Story) => (
      <div style={{ width: 688 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RuleCard>;

export default meta;
type Story = StoryObj<typeof meta>;

// Stand-in for the rule's fields.
const Body = () => (
  <span
    style={{
      font: '400 13px/20px var(--gv-font-family)',
      color: 'var(--gv-text-secondary)',
    }}
  >
    If Do you live in Riverside? is Yes
  </span>
);

const menu = (
  <Menu aria-label="Rule actions">
    <MenuItem id="up">Move up</MenuItem>
    <MenuItem id="delete" variant="danger">
      Delete
    </MenuItem>
  </Menu>
);

const Example = ({
  isHighlighted,
  rank,
}: {
  isHighlighted?: boolean;
  rank?: number;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  return (
    <RuleCard
      title="Go to Your neighbourhood"
      icon="arrow-right-16"
      rank={rank}
      summary="If Do you live in Riverside? is Yes"
      isExpanded={isExpanded}
      onExpandedChange={setIsExpanded}
      isHighlighted={isHighlighted}
      menu={menu}
      menuLabel="Rule actions"
    >
      <Body />
    </RuleCard>
  );
};

export const Default: Story = {
  args: {
    title: 'Go to Your neighbourhood',
    icon: 'arrow-right-16',
    isExpanded: false,
    onExpandedChange: () => {},
    children: null,
  },
  render: () => (
    <div style={{ display: 'grid', gap: 8 }}>
      <Example rank={1} />
      <Example rank={2} isHighlighted />
      <Example />
    </div>
  ),
};
