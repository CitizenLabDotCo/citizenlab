import React from 'react';

import { ideaData } from 'api/ideas/__mocks__/_mockServer';
import { IIdea } from 'api/ideas/types';
import { makeUser } from 'api/users/__mocks__/useUsers';

import { render, screen } from 'utils/testUtils/rtl';

import TypedInBy from './TypedInBy';

const mockUserById = jest.fn();
jest.mock('api/users/useUserById', () => (id?: string) => mockUserById(id));

const author = makeUser({ first_name: 'Rita', last_name: 'Resident' }, 'author-id');
const manager = makeUser({ first_name: 'Jane', last_name: 'Doe' }, 'manager-id');

const response = (
  typedInById: string | undefined,
  included: IIdea['included']
): IIdea => ({
  data: {
    ...ideaData[0],
    relationships: {
      ...ideaData[0].relationships,
      typed_in_by: typedInById
        ? { data: { id: typedInById, type: 'user' } }
        : undefined,
    },
  },
  included,
});

describe('TypedInBy', () => {
  beforeEach(() => mockUserById.mockReturnValue({ data: undefined }));

  it('names the manager who typed in the response, from the included users', () => {
    render(
      <TypedInBy
        response={response('manager-id', [author.data, manager.data])}
      />
    );

    expect(screen.getByText('Typed in by Jane Doe')).toBeInTheDocument();
    expect(mockUserById).toHaveBeenCalledWith(undefined);
  });

  it('shows nothing for a response no manager typed in', () => {
    render(<TypedInBy response={response(undefined, [author.data])} />);

    expect(screen.queryByText(/Typed in by/)).not.toBeInTheDocument();
  });

  it('names the manager from the cached user when the response comes without its included users', () => {
    mockUserById.mockReturnValue({ data: manager });
    render(<TypedInBy response={response('manager-id', undefined)} />);

    expect(mockUserById).toHaveBeenCalledWith('manager-id');
    expect(screen.getByText('Typed in by Jane Doe')).toBeInTheDocument();
  });

  it('shows nothing while that user is not known', () => {
    render(<TypedInBy response={response('manager-id', undefined)} />);

    expect(screen.queryByText(/Typed in by/)).not.toBeInTheDocument();
  });
});
