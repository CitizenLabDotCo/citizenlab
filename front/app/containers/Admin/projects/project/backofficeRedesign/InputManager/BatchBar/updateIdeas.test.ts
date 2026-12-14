import { QueryClient } from '@tanstack/react-query';

import { IIdeaData } from 'api/ideas/types';
import { updateIdea } from 'api/ideas/useUpdateIdea';

import updateIdeas from './updateIdeas';

jest.mock('api/ideas/useUpdateIdea', () => ({
  updateIdea: jest.fn(),
  invalidateAfterIdeaUpdate: jest.fn(),
}));

const mockUpdateIdea = jest.mocked(updateIdea);

const idea = (id: string) => ({ id } as IIdeaData); // Only the id is read.

describe('updateIdeas', () => {
  it('returns the inputs that saved, leaving out the ones that failed', async () => {
    mockUpdateIdea.mockImplementation(({ id }) =>
      id === 'b'
        ? Promise.reject(new Error('failed'))
        : Promise.resolve({ data: idea(id) } as never)
    );

    const updated = await updateIdeas(
      new QueryClient(),
      [idea('a'), idea('b'), idea('c')],
      () => ({ topic_ids: ['parks'] })
    );

    expect(updated.map((result) => result.data.id)).toEqual(['a', 'c']);
    expect(mockUpdateIdea).toHaveBeenCalledWith({
      id: 'b',
      requestBody: { topic_ids: ['parks'] },
    });
  });
});
