import React, { useState } from 'react';

import Button from '../Button';
import FileChip from '../FileChip';

import ChatComposer from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Inputs/ChatComposer',
  component: ChatComposer,
  args: {
    'aria-label': 'Your question',
    value: '',
    onChange: () => {},
    onSend: () => {},
    sendLabel: 'Send',
  },
} satisfies Meta<typeof ChatComposer>;

export default meta;
type Story = StoryObj<typeof meta>;

const Composer = () => {
  const [value, setValue] = useState('');

  return (
    <div style={{ width: 400 }}>
      <ChatComposer
        aria-label="Your question"
        value={value}
        onChange={setValue}
        onSend={() => setValue('')}
        sendLabel="Send"
        placeholder="Ask a question…"
        header={
          <Button variant="quiet" size={28} icon="list-14" hasMenu>
            All 124 ideas
          </Button>
        }
      />
    </div>
  );
};

export const Default: Story = {
  render: () => <Composer />,
};

// Under the title of an empty chat: the text gets three lines.
export const FirstView: Story = {
  args: { place: 'firstView', placeholder: 'Ask about these ideas…' },
};

export const Answering: Story = {
  args: {
    value: 'And who asks for it?',
    isPending: true,
    pendingReason: 'Wait for this answer',
  },
};

export const NothingToRead: Story = {
  args: {
    note: 'No ideas to read. Clear the filters to ask about the whole phase.',
  },
};

export const Locked: Story = {
  args: {
    lockedMessage:
      'Asking questions is not in your plan. Ask your Government Success Manager to add it.',
  },
};

export const WithFiles: Story = {
  args: {
    canSendWithoutText: true,
    attach: {
      label: 'Add files',
      acceptedFileTypes: ['.pdf', '.docx', '.txt'],
      onSelect: () => {},
    },
    attachments: (
      <>
        <FileChip
          name="Mobility plan 2025.pdf"
          state="ready"
          detail="2.4 MB"
          removeLabel="Remove Mobility plan 2025.pdf"
          onRemove={() => {}}
        />
        <FileChip
          name="Street survey notes.txt"
          state="uploading"
          detail="Uploading…"
          removeLabel="Cancel the upload of Street survey notes.txt"
          onRemove={() => {}}
        />
        <FileChip
          name="Site photo.heic"
          state="error"
          detail="Use a PDF, Word or text file"
          removeLabel="Remove Site photo.heic"
          onRemove={() => {}}
        />
      </>
    ),
  },
};

export const FilesFull: Story = {
  args: {
    attach: {
      label: 'Add files',
      acceptedFileTypes: ['.pdf'],
      onSelect: () => {},
      disabledReason: 'Up to 5 files. Remove one to add another',
    },
  },
};
