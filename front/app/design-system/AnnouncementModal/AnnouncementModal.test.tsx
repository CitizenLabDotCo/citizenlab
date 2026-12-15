import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import AnnouncementModal from '.';

const renderModal = ({
  onLater = jest.fn(),
  isPending = false,
}: {
  onLater?: () => void;
  isPending?: boolean;
}) =>
  render(
    <AnnouncementModal
      isOpen
      media={null}
      title="Try the new back office"
      points={['Everything for a phase on one page']}
      primaryAction={{
        label: 'Try it now',
        onPress: jest.fn(),
        isPending,
      }}
      secondaryAction={{ label: 'Later', onPress: onLater }}
    />
  );

describe('AnnouncementModal', () => {
  it('runs the secondary action on Escape', async () => {
    const user = userEvent.setup();
    const onLater = jest.fn();
    renderModal({ onLater });

    await user.keyboard('{Escape}');

    expect(onLater).toHaveBeenCalledTimes(1);
  });

  it('runs the secondary action from the close button', async () => {
    const user = userEvent.setup();
    const onLater = jest.fn();
    renderModal({ onLater });

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(onLater).toHaveBeenCalledTimes(1);
  });

  it('ignores Escape and Later while the primary action is pending', async () => {
    const user = userEvent.setup();
    const onLater = jest.fn();
    renderModal({ onLater, isPending: true });

    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Later' }));

    expect(onLater).not.toHaveBeenCalled();
    expect(
      screen.getByRole('dialog', { name: 'Try the new back office' })
    ).toBeInTheDocument();
  });
});
