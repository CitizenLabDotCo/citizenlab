import React from 'react';

import { makeAdmin, makeUser } from 'api/users/__mocks__/useUsers';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import AccessPeopleRow from './AccessPeopleRow';

const manager = makeUser(
  { first_name: 'Daan', last_name: 'Verhoeven', roles: [] },
  'manager-id'
).data;

describe('AccessPeopleRow', () => {
  it('offers to remove a manager', async () => {
    const user = userEvent.setup();
    const onRemove = jest.fn();
    render(
      <AccessPeopleRow user={manager} isAuthUser={false} onRemove={onRemove} />
    );

    await user.click(
      screen.getByRole('button', { name: 'Access of Daan Verhoeven' })
    );
    await user.click(screen.getByRole('menuitem', { name: 'Remove' }));

    expect(onRemove).toHaveBeenCalledWith(manager);
  });

  it('shows an admin without a menu', () => {
    render(
      <AccessPeopleRow
        user={makeAdmin().data}
        isAuthUser={false}
        onRemove={jest.fn()}
      />
    );

    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the signed-in manager without a menu', () => {
    render(<AccessPeopleRow user={manager} isAuthUser onRemove={jest.fn()} />);

    expect(screen.getByText('Manager')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
