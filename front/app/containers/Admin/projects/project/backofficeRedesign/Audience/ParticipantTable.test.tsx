import React from 'react';

import { makeUser } from 'api/users/__mocks__/useUsers';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import ParticipantTable from './ParticipantTable';

// The role and options cells pull in auth and mutations that say nothing about
// the table itself.
jest.mock('components/admin/UsersTable/UserRole', () => () => null);
jest.mock('components/admin/UsersTable/ActionsMenu', () => () => null);

const makeParticipant = (id: string, firstName: string, lastName: string) => ({
  ...makeUser({
    first_name: firstName,
    last_name: lastName,
    email: `${firstName.toLowerCase()}@example.com`,
    registration_completed_at: '2026-10-12T09:00:00.000Z',
  }).data,
  id,
});

const users = [
  makeParticipant('u1', 'Ada', 'Lovelace'),
  makeParticipant('u2', 'Alan', 'Turing'),
];

const renderTable = (onSelectionChange = jest.fn()) =>
  render(
    <ParticipantTable
      users={users}
      sort="-registration_completed_at"
      onSort={jest.fn()}
      page={1}
      pageCount={1}
      onPageChange={jest.fn()}
      selectedIds={new Set()}
      onSelectionChange={onSelectionChange}
    />
  );

describe('ParticipantTable', () => {
  it('lists each participant with their email', () => {
    renderTable();

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('alan@example.com')).toBeInTheDocument();
  });

  it('reports the ticked participant', async () => {
    const user = userEvent.setup();
    const onSelectionChange = jest.fn();
    renderTable(onSelectionChange);

    await user.click(
      screen.getByRole('checkbox', {
        name: 'Select participant Alan Turing alan@example.com',
      })
    );

    expect(onSelectionChange).toHaveBeenCalledWith(new Set(['u2']));
  });
});
