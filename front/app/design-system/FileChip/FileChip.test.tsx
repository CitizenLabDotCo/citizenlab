import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import FileChip from '.';

it('shows the name and the size of a ready file, and removes it', async () => {
  const user = userEvent.setup();
  const onRemove = jest.fn();
  render(
    <FileChip
      name="plan.pdf"
      state="ready"
      detail="2.4 MB"
      removeLabel="Remove plan.pdf"
      onRemove={onRemove}
    />
  );

  expect(screen.getByText('plan.pdf')).toBeInTheDocument();
  expect(screen.getByText('2.4 MB')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Remove plan.pdf' }));

  expect(onRemove).toHaveBeenCalledTimes(1);
});

it('announces why a file cannot be sent', () => {
  render(
    <FileChip
      name="photo.heic"
      state="error"
      detail="Use a PDF, Word or text file"
      removeLabel="Remove photo.heic"
      onRemove={() => {}}
    />
  );

  expect(screen.getByRole('alert')).toHaveTextContent(
    'Use a PDF, Word or text file'
  );
});
