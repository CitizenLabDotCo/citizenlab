import React, { useState } from 'react';

import Button from '../Button';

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
