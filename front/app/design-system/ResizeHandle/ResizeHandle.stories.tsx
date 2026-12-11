import React, { useState } from 'react';

import ResizeHandle from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Layout/ResizeHandle',
  component: ResizeHandle,
  args: {
    'aria-label': 'Resize the panel',
    value: 320,
    min: 240,
    max: 560,
    onChange: () => {},
  },
} satisfies Meta<typeof ResizeHandle>;

export default meta;
type Story = StoryObj<typeof meta>;

const ResizablePanel = () => {
  const [width, setWidth] = useState(320);

  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
      <div
        style={{
          position: 'relative',
          width,
          height: 240,
          background: 'var(--gv-surface-panel-subtle)',
        }}
      >
        <ResizeHandle
          aria-label="Resize the panel"
          value={width}
          min={240}
          max={560}
          onChange={setWidth}
        />
      </div>
    </div>
  );
};

export const Default: Story = {
  render: () => <ResizablePanel />,
};
