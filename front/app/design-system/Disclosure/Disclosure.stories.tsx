import React, { ReactNode } from 'react';

import Badge from '../Badge';
import Icon from '../Icon';
import IconButton from '../IconButton';
import InlineStatus from '../InlineStatus';
import Menu, { MenuItem, MenuTrigger } from '../Menu';
import ReviewStatus from '../ReviewStatus';

import Disclosure from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Layout & containers/Disclosure',
  component: Disclosure,
  args: { title: 'Attachments' },
  decorators: [
    (Story) => (
      <div style={{ width: 420 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Disclosure>;

export default meta;
type Story = StoryObj<typeof Disclosure>;

// Stand-in for the Figma _Slot body.
const Body = () => (
  <span
    style={{
      font: '400 12px/16px var(--gv-font-family)',
      color: 'var(--gv-text-secondary)',
    }}
  >
    Official replies are posted and emailed to the proposer when you publish
    them.
  </span>
);

const Column = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'grid', gap: 24 }}>{children}</div>
);

export const Default: Story = {
  args: { children: <Body /> },
};

export const HeaderDisclosure: Story = {
  render: () => (
    <Column>
      <Disclosure title="Attachments">
        <Body />
      </Disclosure>
      <Disclosure title="Attachments" isDisabled>
        <Body />
      </Disclosure>
      <Disclosure
        title="Tags"
        summary={<Badge icon="check-14">7 tags</Badge>}
        keepSummary
        isExpanded
      >
        <Body />
      </Disclosure>
    </Column>
  ),
};

export const HeaderButton: Story = {
  render: () => (
    <Column>
      <Disclosure header="button" title="Attachments" actionIcon="plus-16" />
      <Disclosure
        header="button"
        title="Attachments"
        actionIcon="plus-16"
        isDisabled
      />
      <Disclosure
        header="button"
        title="Use a previous survey"
        actionIcon="chevron-right-16"
        disabledReason="Delete the questions to use a previous survey"
      />
      <Disclosure
        header="button"
        title="Idea tags"
        actionIcon="chevron-right-16"
        status={<ReviewStatus status="reviewed" />}
        summary={<Badge tone="selected">4 tags</Badge>}
      />
      <Disclosure
        header="button"
        title="Auto-tag"
        actionIcon="sparkle-16"
        summary={<Badge icon="check-14">19 auto tags</Badge>}
        wholeSummary
      />
      <Disclosure
        header="button"
        title="Delete survey results"
        actionIcon="trash-2-16"
        tone="danger"
      />
    </Column>
  ),
};

export const HeaderStatic: Story = {
  render: () => (
    <Column>
      <Disclosure
        header="static"
        title="Attachments"
        actions={<IconButton icon="plus-16" aria-label="Add an attachment" />}
      />
      <Disclosure
        header="static"
        title="Attachments"
        actions={<IconButton icon="plus-16" aria-label="Add an attachment" />}
      >
        <Body />
      </Disclosure>
    </Column>
  ),
};

// A description under the title, as in Import paper form.
export const WithDescription: Story = {
  render: () => (
    <Column>
      <Disclosure
        header="static"
        title="Paper forms"
        description="Ideas collected on paper"
        actions={<IconButton icon="upload-16" aria-label="Import scans" />}
      />
      <Disclosure
        header="static"
        title="Spreadsheet"
        description="Ideas collected in another tool or on paper"
        actions={<IconButton icon="upload-16" aria-label="Import file" />}
      />
    </Column>
  ),
};

// Every optional slot of the header, in Figma order.
export const Slots: Story = {
  render: () => (
    <Column>
      <Disclosure title="Survey" status={<ReviewStatus status="toReview" />}>
        <Body />
      </Disclosure>
      <Disclosure
        title="Survey options"
        status={<ReviewStatus status="toSet" />}
      >
        <Body />
      </Disclosure>
      <Disclosure title="Input form" summary={<Badge>Idea</Badge>}>
        <Body />
      </Disclosure>
      <Disclosure
        title="Voting method"
        status={<ReviewStatus status="reviewed" />}
        summary={<Badge tone="selected">Budget</Badge>}
      >
        <Body />
      </Disclosure>
      <Disclosure
        title="A very long setting title that has to truncate before anything else does"
        summary={<Badge>Default</Badge>}
      >
        <Body />
      </Disclosure>
    </Column>
  ),
};

export const HeaderMenu: Story = {
  render: () => (
    <Disclosure
      header="menu"
      title="Sorting"
      tooltip="The order ideas are shown in by default."
      status={<ReviewStatus status="toReview" />}
      summary={<Badge>Trending</Badge>}
      menu={
        <Menu
          aria-label="Sorting"
          selectionMode="single"
          selectedKeys={new Set(['trending'])}
        >
          <MenuItem id="trending">Trending</MenuItem>
          <MenuItem id="new">Most recent</MenuItem>
          <MenuItem id="popular">Most reactions</MenuItem>
        </Menu>
      }
    />
  ),
};

export const WithNotice: Story = {
  render: () => (
    <Column>
      <Disclosure
        title="Auto-tag"
        summary={<Badge icon="check-14">7 auto tags</Badge>}
        notice={
          <InlineStatus
            message="14 ideas without tags"
            action={{ label: 'Tag new ideas', onPress: () => {} }}
          />
        }
      >
        <Body />
      </Disclosure>
      <Disclosure
        header="button"
        title="Auto-tag"
        actionIcon="sparkle-16"
        notice={
          <InlineStatus
            message="Auto-tag stopped after 40 of 124 ideas. The tags made so far are kept."
            action={{ label: 'Try again', onPress: () => {} }}
          />
        }
      />
    </Column>
  ),
};

// A leading icon or number, actions next to the toggle, and a highlighted card.
export const LeadingAndActions: Story = {
  render: () => {
    const actions = (
      <MenuTrigger>
        <IconButton icon="more-horizontal-16" aria-label="Rule actions" />
        <Menu aria-label="Rule actions">
          <MenuItem id="up">Move up</MenuItem>
          <MenuItem id="delete" variant="danger">
            Delete
          </MenuItem>
        </Menu>
      </MenuTrigger>
    );
    return (
      <Column>
        <Disclosure
          title="Go to Page 3: Your neighbourhood"
          description="If Do you live here? is Yes"
          leading={<Icon name="arrow-right-16" />}
          actions={actions}
        >
          <Body />
        </Disclosure>
        <Disclosure
          title="Go to Ending"
          description="If Do you live here? is not answered"
          leading={<Icon name="arrow-right-16" />}
          actions={actions}
          isHighlighted
        >
          <Body />
        </Disclosure>
      </Column>
    );
  },
};
