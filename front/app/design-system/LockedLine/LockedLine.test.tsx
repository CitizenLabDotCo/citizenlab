import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import LockedLine from '.';

it('says what the plan lacks', () => {
  render(<LockedLine>Asking questions is not in your plan.</LockedLine>);

  expect(
    screen.getByText('Asking questions is not in your plan.')
  ).toBeInTheDocument();
});
