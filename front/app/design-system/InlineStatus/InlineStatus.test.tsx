import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import InlineStatus from '.';

describe('InlineStatus', () => {
  it('announces the notice and runs its action', async () => {
    const onPress = jest.fn();
    render(
      <InlineStatus
        message="The answer could not be made."
        action={{ label: 'Try again', onPress }}
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'The answer could not be made.'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onPress).toHaveBeenCalled();
  });
});
