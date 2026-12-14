import React from 'react';

import { ideaData } from 'api/ideas/__mocks__/_mockServer';
import { IIdeaData } from 'api/ideas/types';

import { render, screen } from 'utils/testUtils/rtl';

import CitationPreview from './CitationPreview';

let mockInput: IIdeaData;
jest.mock('api/ideas/useIdeaById', () => () => ({
  data: { data: mockInput },
}));
jest.mock('./useCitedInputTitle', () => () => 'Benches by the river');

const input = (supportsPublicVisibility: boolean): IIdeaData => ({
  ...ideaData[0],
  attributes: {
    ...ideaData[0].attributes,
    author_name: 'Jan',
    likes_count: 3,
    channel: 'online',
    supports_public_visibility: supportsPublicVisibility,
  },
});

describe('CitationPreview', () => {
  it('says who sent an idea, its likes and its channel', () => {
    mockInput = input(true);
    render(<CitationPreview inputId="idea" number={1} quote={undefined} />);

    expect(screen.getByText('Jan · 3 likes · Online')).toBeInTheDocument();
  });

  it('leaves likes out for a survey response', () => {
    mockInput = input(false);
    render(<CitationPreview inputId="response" number={1} quote={undefined} />);

    expect(screen.getByText('Jan · Online')).toBeInTheDocument();
  });
});
