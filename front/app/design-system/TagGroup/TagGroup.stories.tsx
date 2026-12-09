import React, { useState } from 'react';

import { Key, TagGroup as AriaTagGroup, TagList } from 'react-aria-components';

import TagGroup, { InlineTagGroup, Tag, TagAdd } from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Forms/Tag group',
  component: TagGroup,
} satisfies Meta<typeof TagGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

const RemovableDistricts = () => {
  const [districts, setDistricts] = useState([
    { id: 'harbour', name: 'Harbour' },
    { id: 'old-town', name: 'Old Town' },
    { id: 'riverside', name: 'Riverside' },
  ]);

  return (
    <div style={{ width: 328 }}>
      <TagGroup
        label="Districts"
        items={districts}
        onRemove={(keys: Set<Key>) =>
          setDistricts((current) =>
            current.filter((district) => !keys.has(district.id))
          )
        }
        add={<TagAdd>Add tag</TagAdd>}
      >
        {(district) => <Tag id={district.id}>{district.name}</Tag>}
      </TagGroup>
    </div>
  );
};

export const Default: Story = {
  args: { label: 'Districts', children: null },
  render: () => <RemovableDistricts />,
};

// Removable Yes / No. Hover the x, or tab in for Focused.
export const Tags: Story = {
  args: { label: 'Districts', children: null },
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <AriaTagGroup aria-label="Removable" onRemove={() => {}}>
        <TagList style={{ display: 'flex', gap: 16 }}>
          <Tag id="default">Harbour</Tag>
        </TagList>
      </AriaTagGroup>
      <AriaTagGroup aria-label="Not removable">
        <TagList style={{ display: 'flex', gap: 16 }}>
          <Tag id="default">Harbour</Tag>
        </TagList>
      </AriaTagGroup>
      <AriaTagGroup aria-label="With an icon" onRemove={() => {}}>
        <TagList style={{ display: 'flex', gap: 16 }}>
          <Tag id="icon" icon="sparkle-16">
            Harbour
          </Tag>
        </TagList>
      </AriaTagGroup>
      <AriaTagGroup aria-label="Who set it, and internal">
        <TagList style={{ display: 'flex', gap: 16 }}>
          <Tag id="person" icon="user-16">
            Harbour
          </Tag>
          <Tag
            id="ai"
            icon="sparkle-16"
            iconTone="ai"
            endIcon={{ name: 'lock-16', label: 'Internal' }}
          >
            Old Town
          </Tag>
        </TagList>
      </AriaTagGroup>
      <AriaTagGroup aria-label="Neutral">
        <TagList style={{ display: 'flex', gap: 16 }}>
          <Tag id="culture" variant="neutral">
            Culture
          </Tag>
        </TagList>
      </AriaTagGroup>
      <TagAdd>Add tag</TagAdd>
      <AriaTagGroup aria-label="Outlined" onRemove={() => {}}>
        <TagList style={{ display: 'flex', gap: 6 }}>
          <Tag id="environment" variant="outlined">
            Environment
          </Tag>
        </TagList>
      </AriaTagGroup>
      <TagAdd variant="link">Add tag</TagAdd>
    </div>
  ),
};

// Tags in a narrow table cell: they share the width and long names end in an ellipsis.
export const InlineInNarrowCell: Story = {
  args: { label: 'Tags', children: null },
  render: () => (
    <div style={{ width: 168, outline: '1px dashed' }}>
      <InlineTagGroup aria-label="Tags" className="story-inline-tags">
        <Tag id="nature">Nature and biodiversity</Tag>
        <Tag id="waste">Cleanliness and waste</Tag>
      </InlineTagGroup>
      <style>{`.story-inline-tags { display: flex; gap: 4px; min-width: 0; }`}</style>
    </div>
  ),
};
