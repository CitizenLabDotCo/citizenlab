import React from 'react';

import { fireEvent, render, screen } from 'utils/testUtils/rtl';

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
