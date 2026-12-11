import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import PanelCommentDeletionModal from './PanelCommentDeletionModal';

// The button is drawn anew once its disabled reason goes, so find it each time.
const confirmButton = () =>
  screen.getByRole('button', { name: 'Delete this comment' });

const renderModal = (onDelete = jest.fn()) =>
  render(
    <PanelCommentDeletionModal
      isOpen
      onClose={jest.fn()}
      onDelete={onDelete}
      isPending={false}
    />
  );

describe('PanelCommentDeletionModal', () => {
  it('only deletes once a reason is chosen', async () => {
    const user = userEvent.setup();
    const onDelete = jest.fn();
    renderModal(onDelete);

    await user.click(confirmButton());
    expect(onDelete).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole('radio', { name: 'This does not belong here' })
    );
    await user.click(confirmButton());
    expect(onDelete).toHaveBeenCalledWith({ reason_code: 'irrelevant' });
  });

  it('sends the explanation of another reason', async () => {
    const user = userEvent.setup();
    const onDelete = jest.fn();
    renderModal(onDelete);

    await user.click(screen.getByRole('radio', { name: 'Other reason' }));
    await user.click(confirmButton());
    expect(onDelete).not.toHaveBeenCalled();

    await user.type(
      screen.getByRole('textbox', { name: 'Describe the reason' }),
      'Personal data'
    );
    await user.click(confirmButton());
    expect(onDelete).toHaveBeenCalledWith({
      reason_code: 'other',
      other_reason: 'Personal data',
    });
  });
});
