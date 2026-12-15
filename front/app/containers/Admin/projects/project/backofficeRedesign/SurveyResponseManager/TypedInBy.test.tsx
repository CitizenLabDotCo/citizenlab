import React from 'react';

import { ideaData } from 'api/ideas/__mocks__/_mockServer';
import { IIdeaData } from 'api/ideas/types';

import { render, screen } from 'utils/testUtils/rtl';

import TypedInBy from './TypedInBy';

const mockUseUserById = jest.fn();
jest.mock('api/users/useUserById', () => (id?: string) => mockUseUserById(id));

const response = (typedInById?: string): IIdeaData => ({
  ...ideaData[0],
  relationships: {
    ...ideaData[0].relationships,
    typed_in_by: typedInById
      ? { data: { id: typedInById, type: 'user' } }
      : undefined,
  },
});

describe('TypedInBy', () => {
  beforeEach(() => {
    mockUseUserById.mockImplementation((id?: string) => ({
      data: id
        ? { data: { id, attributes: { first_name: 'Jane', last_name: 'Doe' } } }
        : undefined,
    }));
  });

  it('names the manager who typed in the response', () => {
    render(<TypedInBy response={response('manager-id')} />);

    expect(mockUseUserById).toHaveBeenCalledWith('manager-id');
    expect(screen.getByText('Typed in by Jane Doe')).toBeInTheDocument();
  });

  it('shows nothing for a response no manager typed in', () => {
    render(<TypedInBy response={response()} />);

    expect(screen.queryByText(/Typed in by/)).not.toBeInTheDocument();
  });
});
