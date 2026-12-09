import React from 'react';

import IconButton from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Actions/IconButton',
  component: IconButton,
  args: { icon: 'chevron-down-16', 'aria-label': 'Open' },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const sizes = [28, 24] as const;

const Row = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
    {children}
  </div>
);

export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      {sizes.map((size) => (
        <Row key={`ghost-${size}`}>
          <IconButton icon="chevron-down-16" aria-label="Open" size={size} />
          <IconButton
            icon="chevron-down-16"
            aria-label="Open"
            size={size}
            isDisabled
          />
        </Row>
      ))}
      <Row>
        <IconButton
          icon="chevron-left-16"
          aria-label="Previous"
          size={30}
          tone="strong"
        />
        <IconButton icon="x-20" aria-label="Close" size={30} tone="strong" />
      </Row>
      <Row>
        <IconButton icon="thumbs-up-16" aria-label="Good answer" isSelected />
        <IconButton
          icon="thumbs-down-16"
          aria-label="Bad answer"
          isSelected={false}
        />
      </Row>
      <Row>
        <IconButton
          icon="search-16"
          aria-label="Search"
          variant="bordered"
          size={32}
        />
        <IconButton
          icon="list-filter-16"
          aria-label="Filter"
          variant="bordered"
          size={32}
          isSelected
        />
      </Row>
      {sizes.map((size) => (
        <Row key={`bordered-${size}`}>
          <IconButton
            icon="chevron-down-16"
            aria-label="Open"
            variant="bordered"
            size={size}
          />
          <IconButton
            icon="chevron-down-16"
            aria-label="Open"
            variant="bordered"
            size={size}
            isDisabled
          />
          <IconButton
            icon="chevron-down-16"
            aria-label="Filter"
            variant="bordered"
            size={size}
            isSelected
          />
          <IconButton
            icon="chevron-down-16"
            aria-label="Filter"
            variant="bordered"
            size={size}
            isSelected
            isDisabled
          />
        </Row>
      ))}
    </div>
  ),
};

// Looks disabled, stays focusable; hover or focus shows why. Pressing does nothing.
export const DisabledWithReason: Story = {
  render: () => (
    <Row>
      <IconButton
        icon="download-16"
        aria-label="Download"
        disabledReason="Nobody signed up yet"
        onPress={() => window.alert('pressed')}
      />
    </Row>
  ),
};

export const AiSend: Story = {
  render: () => (
    <Row>
      <IconButton variant="ai" icon="arrow-up-16" aria-label="Send" />
      <IconButton
        variant="ai"
        icon="arrow-up-16"
        aria-label="Send"
        disabledReason="Wait for this answer"
      />
    </Row>
  ),
};

// The assistant's star on a ghost button: an action the assistant takes.
export const AiTone: Story = {
  render: () => (
    <Row>
      <IconButton
        tone="ai"
        icon="sparkle-16"
        aria-label="Summarize in the chat"
      />
    </Row>
  ),
};

export const Round: Story = {
  render: () => (
    <Row>
      <IconButton
        variant="bordered"
        isRound
        icon="plus-16"
        aria-label="Add files"
      />
      <IconButton
        variant="bordered"
        isRound
        icon="plus-16"
        aria-label="Add files"
        disabledReason="Up to 5 files. Remove one to add another"
      />
    </Row>
  ),
};
