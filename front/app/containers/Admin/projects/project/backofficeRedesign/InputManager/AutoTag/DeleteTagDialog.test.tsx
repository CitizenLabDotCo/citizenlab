import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import DeleteTagDialog from './DeleteTagDialog';

const tag = { id: 'tag-1', name: 'Mobility' };

describe('DeleteTagDialog', () => {
  it('deletes the tag once the delete is confirmed, and stays open until it is gone', async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn();
    const onClose = jest.fn();

    render(
      <DeleteTagDialog
        tag={tag}
        isPending={false}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByRole('alertdialog')).toHaveTextContent('Mobility');
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'This cannot be undone.'
    );

    await user.click(screen.getByRole('button', { name: 'Delete tag' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('shows the delete as pending while it runs', () => {
    render(
      <DeleteTagDialog
        tag={tag}
        isPending
        onClose={jest.fn()}
        onConfirm={jest.fn()}
      />
    );

    expect(screen.getByRole('button', { name: 'Delete tag' })).toHaveAttribute(
      'data-pending',
      'true'
    );
  });

  it('keeps the tag when the delete is cancelled', async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn();
    const onClose = jest.fn();

    render(
      <DeleteTagDialog
        tag={tag}
        isPending={false}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('stays closed without a tag', () => {
    render(
      <DeleteTagDialog
        tag={null}
        isPending={false}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
      />
    );

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
