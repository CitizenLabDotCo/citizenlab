import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import ActionStatus from '.';

describe('ActionStatus', () => {
  it('announces a running action without a dismiss button', () => {
    render(
      <ActionStatus
        state="busy"
        message="Updating 3 ideas…"
        onDismiss={jest.fn()}
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent('Updating 3 ideas…');
    expect(
      screen.queryByRole('button', { name: 'Dismiss' })
    ).not.toBeInTheDocument();
  });

  it('takes focus when it appears, so focus is not lost', () => {
    render(
      <ActionStatus
        state="busy"
        message="Updating 3 ideas…"
        onDismiss={jest.fn()}
      />
    );

    expect(
      screen.getByRole('status').parentElement?.parentElement
    ).toHaveFocus();
  });

  it('can be dismissed once the action is done', async () => {
    const onDismiss = jest.fn();
    render(
      <ActionStatus
        state="done"
        message="3 ideas marked as Accepted"
        onDismiss={onDismiss}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

    expect(onDismiss).toHaveBeenCalled();
  });

  it('offers an action once the action is done', async () => {
    const onUndo = jest.fn();
    render(
      <ActionStatus
        state="done"
        message="3 responses deleted"
        onDismiss={jest.fn()}
        action={{ label: 'Undo', onPress: onUndo }}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));

    expect(onUndo).toHaveBeenCalled();
  });

  it('keeps the same status region from busy to done', () => {
    const { rerender } = render(
      <ActionStatus
        state="busy"
        message="Updating 3 ideas…"
        onDismiss={jest.fn()}
      />
    );
    const status = screen.getByRole('status');

    rerender(
      <ActionStatus
        state="done"
        message="3 ideas marked as Accepted"
        onDismiss={jest.fn()}
      />
    );

    expect(screen.getByRole('status')).toBe(status);
    expect(status).toHaveTextContent('3 ideas marked as Accepted');
  });

  it('reports a failure in a separate alert, keeping the status region', () => {
    const { rerender } = render(
      <ActionStatus
        state="busy"
        message="Updating 3 ideas…"
        onDismiss={jest.fn()}
      />
    );
    const status = screen.getByRole('status');

    rerender(
      <ActionStatus
        state="failed"
        message="Could not update 1 of 3. Please try again."
        onDismiss={jest.fn()}
      />
    );

    expect(screen.getByRole('status')).toBe(status);
    expect(status).toBeEmptyDOMElement();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Could not update 1 of 3.'
    );
  });
});
