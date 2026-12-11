import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import AlertDialog from '.';

describe('AlertDialog', () => {
  it('is described by its body text', () => {
    render(
      <AlertDialog
        title="Delete project"
        confirmLabel="Delete"
        onConfirm={jest.fn()}
        isOpen
        onOpenChange={jest.fn()}
      >
        This cannot be undone.
      </AlertDialog>
    );

    expect(
      screen.getByRole('alertdialog', { name: 'Delete project' })
    ).toHaveAccessibleDescription('This cannot be undone.');
  });

  it('starts with focus on Cancel', () => {
    render(
      <AlertDialog
        title="Delete project"
        confirmLabel="Delete"
        onConfirm={jest.fn()}
        isOpen
        onOpenChange={jest.fn()}
      >
        This cannot be undone.
      </AlertDialog>
    );

    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('keeps the action off until the confirmation word is typed', async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn();
    render(
      <AlertDialog
        title="Delete phase"
        confirmLabel="Delete phase"
        onConfirm={onConfirm}
        confirmationWord="DELETE"
        isOpen
        onOpenChange={jest.fn()}
      >
        This cannot be undone.
      </AlertDialog>
    );

    const confirm = screen.getByRole('button', { name: 'Delete phase' });
    expect(confirm).toBeDisabled();

    await user.type(
      screen.getByRole('textbox', { name: 'Type DELETE to confirm' }),
      'delete'
    );
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalled();
  });

  it('says why the action failed', () => {
    render(
      <AlertDialog
        title="Delete project"
        confirmLabel="Delete"
        onConfirm={jest.fn()}
        isOpen
        onOpenChange={jest.fn()}
        errorMessage="The project could not be deleted. Try again."
      >
        This cannot be undone.
      </AlertDialog>
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'The project could not be deleted. Try again.'
    );
  });

  it('clears the typed word when the caller closes it', async () => {
    const user = userEvent.setup();
    const dialog = (isOpen: boolean) => (
      <AlertDialog
        title="Delete phase"
        confirmLabel="Delete phase"
        onConfirm={jest.fn()}
        confirmationWord="DELETE"
        isOpen={isOpen}
        onOpenChange={jest.fn()}
      >
        This cannot be undone.
      </AlertDialog>
    );
    const { rerender } = render(dialog(true));

    await user.type(
      screen.getByRole('textbox', { name: 'Type DELETE to confirm' }),
      'delete'
    );
    expect(screen.getByRole('button', { name: 'Delete phase' })).toBeEnabled();

    rerender(dialog(false));
    rerender(dialog(true));

    expect(
      screen.getByRole('textbox', { name: 'Type DELETE to confirm' })
    ).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Delete phase' })).toBeDisabled();
  });
});
