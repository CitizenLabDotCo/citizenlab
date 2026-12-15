import React from 'react';

import { ideaData } from 'api/ideas/__mocks__/_mockServer';
import { IIdeaData } from 'api/ideas/types';

import { render, screen } from 'utils/testUtils/rtl';

import AuthorName from './AuthorName';

jest.mock('api/users/useUserById', () => () => ({
  data: {
    data: {
      id: 'author',
      type: 'user',
      attributes: { first_name: 'Lucas', last_name: 'Peeters', slug: 'lucas' },
    },
  },
}));

const ideaWith = (
  authorId: string | undefined,
  anonymous: boolean
): IIdeaData => ({
  ...ideaData[0],
  attributes: { ...ideaData[0].attributes, anonymous },
  relationships: {
    ...ideaData[0].relationships,
    author: { data: authorId ? { id: authorId, type: 'user' } : null },
  },
});

describe('AuthorName', () => {
  it('shows an idea whose author deleted their account as anonymous', () => {
    render(<AuthorName idea={ideaWith(undefined, false)} />);

    expect(screen.getByText('Anonymous')).toBeInTheDocument();
    expect(screen.queryByText('unknown author')).not.toBeInTheDocument();
  });

  it('shows an idea posted anonymously as anonymous', () => {
    render(<AuthorName idea={ideaWith(undefined, true)} />);

    expect(screen.getByText('Anonymous')).toBeInTheDocument();
  });

  it("shows the author's name", () => {
    render(<AuthorName idea={ideaWith('author', false)} />);

    expect(screen.getByText(/Lucas/)).toBeInTheDocument();
  });
});
