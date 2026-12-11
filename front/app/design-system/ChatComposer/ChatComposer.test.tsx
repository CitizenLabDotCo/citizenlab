import React from 'react';

import { fireEvent, render, screen, userEvent } from 'utils/testUtils/rtl';

import ChatComposer from '.';

const renderComposer = (value: string, onSend: (text: string) => void) =>
  render(
    <ChatComposer
      aria-label="Your question"
      value={value}
      onChange={() => {}}
      onSend={onSend}
      sendLabel="Send"
    />
  );

it('sends the trimmed text with Enter or the send button', () => {
  const onSend = jest.fn();
  renderComposer('  Who took part? ', onSend);

  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Your question' }), {
    key: 'Enter',
  });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));

  expect(onSend.mock.calls).toEqual([['Who took part?'], ['Who took part?']]);
});

it('starts a new line with Shift+Enter, and sends nothing empty', () => {
  const onSend = jest.fn();
  const { unmount } = renderComposer('Who took part?', onSend);

  fireEvent.keyDown(screen.getByRole('textbox'), {
    key: 'Enter',
    shiftKey: true,
  });
  unmount();

  renderComposer('   ', onSend);
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });

  expect(onSend).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
});

it('says why it cannot send while the last message is answered', async () => {
  const user = userEvent.setup();
  const onSend = jest.fn();
  render(
    <ChatComposer
      aria-label="Your question"
      value="Who took part?"
      onChange={() => {}}
      onSend={onSend}
      sendLabel="Send"
      isPending
      pendingReason="Wait for this answer"
    />
  );

  const send = screen.getByRole('button', { name: 'Send' });
  expect(send).toHaveAttribute('aria-disabled', 'true');
  await user.tab();
  await user.tab();
  expect(send).toHaveFocus();
  expect(await screen.findByRole('tooltip')).toHaveTextContent(
    'Wait for this answer'
  );
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
  expect(onSend).not.toHaveBeenCalled();
});

it('shows a note under the box and sends nothing while it shows', () => {
  const onSend = jest.fn();
  render(
    <ChatComposer
      aria-label="Your question"
      value="Who took part?"
      onChange={() => {}}
      onSend={onSend}
      sendLabel="Send"
      note="No ideas to read."
    />
  );

  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });

  expect(onSend).not.toHaveBeenCalled();
  expect(
    screen.getByRole('textbox', { description: 'No ideas to read.' })
  ).toBeInTheDocument();
});

it('replaces the text and send button with a locked line', () => {
  render(
    <ChatComposer
      aria-label="Your question"
      value=""
      onChange={() => {}}
      onSend={() => {}}
      sendLabel="Send"
      lockedMessage="Asking questions is not in your plan."
    />
  );

  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Send' })
  ).not.toBeInTheDocument();
  expect(
    screen.getByText('Asking questions is not in your plan.')
  ).toBeInTheDocument();
});

it('sends without text when a file is ready, and opens the file picker with +', async () => {
  const user = userEvent.setup();
  const onSend = jest.fn();
  const onSelect = jest.fn();
  const { container } = render(
    <ChatComposer
      aria-label="Your question"
      value=""
      onChange={() => {}}
      onSend={onSend}
      sendLabel="Send"
      attachments={<span>plan.pdf</span>}
      canSendWithoutText
      attach={{
        label: 'Add files',
        acceptedFileTypes: ['.pdf'],
        onSelect,
      }}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(onSend).toHaveBeenCalledWith('');
  expect(screen.getByText('plan.pdf')).toBeInTheDocument();

  const input = container.querySelector('input[type="file"]');
  expect(input).toHaveAttribute('accept', '.pdf');
  // Not taken over by the text field around it.
  expect(input).not.toHaveAttribute('aria-label');
  if (!(input instanceof HTMLInputElement)) throw new Error('no file input');
  const file = new File(['text'], 'plan.pdf', { type: 'application/pdf' });
  await user.upload(input, file);

  expect(onSelect).toHaveBeenCalledWith([file]);
});

it('says why no more files can be added', async () => {
  const user = userEvent.setup();
  const { container } = render(
    <ChatComposer
      aria-label="Your question"
      value=""
      onChange={() => {}}
      onSend={() => {}}
      sendLabel="Send"
      attach={{
        label: 'Add files',
        acceptedFileTypes: ['.pdf'],
        onSelect: () => {},
        disabledReason: 'Up to 5 files. Remove one to add another',
      }}
    />
  );

  const add = screen.getByRole('button', { name: 'Add files' });
  expect(add).toHaveAttribute('aria-disabled', 'true');
  expect(container.querySelector('input[type="file"]')).toBeNull();
  await user.hover(add);
  expect(await screen.findByRole('tooltip')).toHaveTextContent(
    'Up to 5 files. Remove one to add another'
  );
});
