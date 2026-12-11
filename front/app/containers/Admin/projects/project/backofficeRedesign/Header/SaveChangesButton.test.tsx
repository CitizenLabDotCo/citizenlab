import React from 'react';

import {
  PageSaveProvider,
  useRegisterPageSaver,
} from 'components/admin/PageSaveContext';

import { render, screen, userEvent, waitFor } from 'utils/testUtils/rtl';

import SaveChangesButton from './SaveChangesButton';

const Panel = ({
  dirty,
  save,
}: {
  dirty: boolean;
  save: () => Promise<void>;
}) => {
  useRegisterPageSaver('panel', { dirty, save });
  return null;
};

const renderButton = (dirty: boolean, save: () => Promise<void>) => (
  <PageSaveProvider>
    <Panel dirty={dirty} save={save} />
    <SaveChangesButton label="Save" backHref="/en/admin/projects/p1" />
  </PageSaveProvider>
);

describe('SaveChangesButton', () => {
  it('shows the check, then leads back to the project until the next edit', async () => {
    let dirty = true;
    const save = jest.fn(async () => {
      dirty = false;
    });
    const { rerender } = render(renderButton(dirty, save));

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    rerender(renderButton(dirty, save));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Saved' })).toBeInTheDocument()
    );
    await waitFor(
      () =>
        expect(
          screen.getByRole('link', { name: 'Back to project' })
        ).toHaveAttribute('href', '/en/admin/projects/p1'),
      { timeout: 2000 }
    );

    rerender(renderButton(true, save));
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('keeps the save label when saving fails', async () => {
    const save = jest.fn().mockRejectedValue(new Error('failed'));
    render(renderButton(true, save));

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Saved' })).toBeNull();
  });
});
