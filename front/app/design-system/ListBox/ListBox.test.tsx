import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import { ReasonKeysContext } from '../disabledReason/reasonKeys';

import ListBox, { ListBoxOption } from '.';

describe('ListBoxOption with a disabled reason', () => {
  it('is marked disabled and cannot be selected', async () => {
    const user = userEvent.setup();
    const onSelectionChange = jest.fn();
    render(
      <ListBox
        aria-label="Status"
        selectionMode="single"
        onSelectionChange={onSelectionChange}
      >
        <ListBoxOption id="new">New</ListBoxOption>
        <ListBoxOption id="done" disabledReason="Not for this phase">
          Done
        </ListBoxOption>
      </ListBox>
    );

    const option = screen.getByRole('option', { name: 'Done' });
    await user.click(option);

    expect(option).toHaveAttribute('aria-disabled', 'true');
    expect(option).toHaveAccessibleDescription('Not for this phase');
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it('ignores the keys of a surrounding Menu or RadioGroup', async () => {
    const user = userEvent.setup();
    const onSelectionChange = jest.fn();
    render(
      <ReasonKeysContext.Provider value={new Set(['done'])}>
        <ListBox
          aria-label="Status"
          selectionMode="single"
          onSelectionChange={onSelectionChange}
        >
          <ListBoxOption id="done">Done</ListBoxOption>
        </ListBox>
      </ReasonKeysContext.Provider>
    );

    await user.click(screen.getByRole('option', { name: 'Done' }));

    expect(onSelectionChange).toHaveBeenCalledTimes(1);
  });
});

describe('ListBox nav variant', () => {
  it('marks the selected row without a check and still selects on click', async () => {
    const user = userEvent.setup();
    const onSelectionChange = jest.fn();
    const { container } = render(
      <ListBox
        aria-label="Messages to review"
        selectionMode="single"
        selectedKeys={new Set(['one'])}
        onSelectionChange={onSelectionChange}
        variant="nav"
      >
        <ListBoxOption id="one" description="Email · Today, 09:12">
          Water fountains
        </ListBoxOption>
        <ListBoxOption id="two" description="Audio · 28 Nov">
          Market square
        </ListBoxOption>
      </ListBox>
    );

    expect(
      screen.getByRole('option', { name: /Water fountains/ })
    ).toHaveAttribute('aria-selected', 'true');
    expect(container.querySelectorAll('svg')).toHaveLength(0);

    await user.click(screen.getByRole('option', { name: /Market square/ }));

    expect(onSelectionChange).toHaveBeenCalled();
  });
});
