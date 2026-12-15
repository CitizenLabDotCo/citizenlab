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

  it('shows no action when there is nothing to do', () => {
    render(<InlineStatus message="Could not reach Go Vocal." />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Could not reach Go Vocal.'
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
