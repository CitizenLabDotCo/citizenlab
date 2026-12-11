import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import PanelGroupHeader from '.';

describe('PanelGroupHeader', () => {
  it('folds its content with the toggle in the heading', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    render(
      <PanelGroupHeader
        label="Project details"
        toggle={{
          controls: 'details-content',
          isExpanded: false,
          onPress,
        }}
      />
    );

    const toggle = screen.getByRole('button', { name: 'Project details' });
    expect(
      screen.getByRole('heading', { name: 'Project details' })
    ).toContainElement(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'details-content');

    await user.click(toggle);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows its action without a toggle', () => {
    render(
      <PanelGroupHeader
        label="Events"
        action={<button type="button">New event</button>}
      />
    );

    expect(screen.getByRole('heading', { name: 'Events' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'New event' })
    ).toBeInTheDocument();
  });
});
