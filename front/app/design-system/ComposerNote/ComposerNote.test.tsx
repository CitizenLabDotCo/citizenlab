import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import ComposerNote from '.';

it('shows the note with the id the message box points at', () => {
  render(<ComposerNote id="note">No ideas to read.</ComposerNote>);

  expect(screen.getByText('No ideas to read.')).toHaveAttribute('id', 'note');
});
