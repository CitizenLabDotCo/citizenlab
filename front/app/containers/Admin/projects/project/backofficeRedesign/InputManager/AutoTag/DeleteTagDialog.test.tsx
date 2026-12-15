import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import DeleteTagDialog from './DeleteTagDialog';

const tag = { id: 'tag-1', name: 'Mobility' };

describe('DeleteTagDialog', () => {
  it('deletes the tag once the delete is confirmed', async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn();
    const onClose = jest.fn();

    render(
      <DeleteTagDialog tag={tag} onClose={onClose} onConfirm={onConfirm} />
    );

    expect(screen.getByRole('alertdialog')).toHaveTextContent('Mobility');
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'This cannot be undone.'
    );

    await user.click(screen.getByRole('button', { name: 'Delete tag' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith(tag);
    expect(onClose).toHaveBeenCalled();
  });

  it('keeps the tag when the delete is cancelled', async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn();
    const onClose = jest.fn();

    render(
      <DeleteTagDialog tag={tag} onClose={onClose} onConfirm={onConfirm} />
    );

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('stays closed without a tag', () => {
    render(
      <DeleteTagDialog tag={null} onClose={jest.fn()} onConfirm={jest.fn()} />
    );

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
