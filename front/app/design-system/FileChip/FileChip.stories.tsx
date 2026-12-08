import React from 'react';

import FileChip from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/AI chat/File chip',
  component: FileChip,
  args: {
    name: 'Mobility plan 2025.pdf',
    state: 'ready',
    detail: '2.4 MB',
    removeLabel: 'Remove Mobility plan 2025.pdf',
    onRemove: () => {},
  },
} satisfies Meta<typeof FileChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const Uploading: Story = {
  args: {
    name: 'Street survey notes.txt',
    state: 'uploading',
    detail: 'Uploading…',
    removeLabel: 'Cancel the upload of Street survey notes.txt',
  },
};

export const Error: Story = {
  args: {
    name: 'Site photo.heic',
    state: 'error',
    detail: 'Use a PDF, Word or text file',
    removeLabel: 'Remove Site photo.heic',
  },
};

export const LongName: Story = {
  render: (args) => (
    <div style={{ width: 280 }}>
      <FileChip
        {...args}
        name="Consultation report on the north district mobility plan, final version.docx"
      />
    </div>
  ),
};
