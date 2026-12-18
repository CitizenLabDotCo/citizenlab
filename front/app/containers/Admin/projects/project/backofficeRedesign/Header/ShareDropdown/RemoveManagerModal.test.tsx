import React from 'react';

import { makeUser } from 'api/users/__mocks__/useUsers';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import RemoveManagerModal from './RemoveManagerModal';

const mutate = jest.fn();
jest.mock('api/project_moderators/useDeleteProjectModerator', () => () => ({
  mutate,
  isPending: false,
}));

const manager = makeUser(
  { first_name: 'Daan', last_name: 'Verhoeven' },
  'manager-id'
).data;

describe('RemoveManagerModal', () => {
  it('removes the manager from the project on confirm', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(
      <RemoveManagerModal
        projectId="project-id"
        user={manager}
        onClose={onClose}
      />
    );

    expect(
      screen.getByRole('dialog', { name: 'Remove manager' })
    ).toHaveTextContent('Daan Verhoeven will no longer be able to manage');

    await user.click(screen.getByRole('button', { name: 'Remove' }));

    expect(mutate).toHaveBeenCalledWith(
      { projectId: 'project-id', userId: 'manager-id' },
      expect.objectContaining({ onSuccess: expect.any(Function) })
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes without removing on cancel', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    mutate.mockClear();
    render(
      <RemoveManagerModal
        projectId="project-id"
        user={manager}
        onClose={onClose}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(mutate).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
});
