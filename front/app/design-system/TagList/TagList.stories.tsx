import React, { useState } from 'react';

import Button from '../Button';
import IconButton from '../IconButton';

import { TagListBar, TagListRow } from '.';

import type { Meta, StoryObj } from '@storybook/react';

const tags = [
  { id: 'mobility', title: 'Mobility', subtags: ['Bike lanes', 'Parking'] },
  { id: 'green', title: 'Green spaces', subtags: [] },
  { id: 'housing', title: 'Housing', subtags: ['Social housing'] },
];

const Example = () => {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const allSelected = selected.size === tags.length;

  const toggle = (set: Set<string>, id: string, isOn: boolean) => {
    const next = new Set(set);
    if (isOn) {
      next.add(id);
    } else {
      next.delete(id);
    }
    return next;
  };

  return (
    <div style={{ width: 444 }}>
      <TagListBar
        isSelected={allSelected}
        isIndeterminate={selected.size > 0 && !allSelected}
        onSelectAll={(isSelected) =>
          setSelected(new Set(isSelected ? tags.map(({ id }) => id) : []))
        }
        selectAllLabel="Select all tags"
        action={
          selected.size > 0 && (
            <Button variant="quietDanger" size={28}>
              Delete
            </Button>
          )
        }
      >
        {selected.size > 0
          ? `${selected.size} selected`
          : `${tags.length} tags`}
      </TagListBar>
      {tags.map((tag) => {
        const isExpanded = expanded.has(tag.id);
        const subtagsId = `story-subtags-${tag.id}`;

        return (
          <div key={tag.id}>
            <TagListRow
              title={tag.title}
              meta={
                tag.subtags.length > 0
                  ? `${tag.subtags.length} subtags`
                  : undefined
              }
              isSelected={selected.has(tag.id)}
              onSelectionChange={(isSelected) =>
                setSelected(toggle(selected, tag.id, isSelected))
              }
              selectLabel={`Select ${tag.title}`}
              showsSelection={selected.size > 0}
              expand={
                tag.subtags.length > 0
                  ? {
                      isExpanded,
                      onToggle: () =>
                        setExpanded(toggle(expanded, tag.id, !isExpanded)),
                      label: `Show the subtags of ${tag.title}`,
                      controls: subtagsId,
                    }
                  : undefined
              }
              actions={<IconButton icon="square-pen-16" aria-label="Edit" />}
            />
            {isExpanded && (
              <div id={subtagsId}>
                {tag.subtags.map((subtag) => (
                  <TagListRow key={subtag} isNested title={subtag} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const meta = {
  title: 'Design system/Data display/Tag list',
  component: Example,
} satisfies Meta<typeof Example>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
