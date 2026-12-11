import React from 'react';

import { fireEvent, render, screen } from 'utils/testUtils/rtl';

import ResizeHandle from '.';

const renderHandle = (onChange: (value: number) => void) =>
  render(
    <ResizeHandle
      aria-label="Resize the chat"
      value={400}
      min={320}
      max={480}
      onChange={onChange}
    />
  );

it('widens the panel with the left arrow and narrows it with the right arrow', () => {
  const onChange = jest.fn();
  renderHandle(onChange);
  const handle = screen.getByRole('separator', { name: 'Resize the chat' });

  fireEvent.keyDown(handle, { key: 'ArrowLeft' });
  fireEvent.keyDown(handle, { key: 'ArrowRight' });

  expect(onChange.mock.calls).toEqual([[416], [384]]);
});

it('keeps the width between its limits', () => {
  const onChange = jest.fn();
  renderHandle(onChange);
  const handle = screen.getByRole('separator', { name: 'Resize the chat' });

  fireEvent.keyDown(handle, { key: 'Home' });
  fireEvent.keyDown(handle, { key: 'End' });

  expect(onChange.mock.calls).toEqual([[480], [320]]);
});
