import { QueryClient } from '@tanstack/react-query';

import {
  deleteIdeas,
  invalidateAfterIdeaDelete,
} from 'api/ideas/useDeleteIdea';

import sendResponseDelete from './sendResponseDelete';

jest.mock('api/ideas/useDeleteIdea', () => ({
  deleteIdeas: jest.fn(),
  invalidateAfterIdeaDelete: jest.fn(),
}));

const mockDeleteIdeas = jest.mocked(deleteIdeas);
const mockInvalidate = jest.mocked(invalidateAfterIdeaDelete);

describe('sendResponseDelete', () => {
  const queryClient = new QueryClient();

  beforeEach(() => {
    mockDeleteIdeas.mockReset();
    mockInvalidate.mockReset();
  });

  it('deletes the responses at once and refreshes the list and counts', async () => {
    mockDeleteIdeas.mockResolvedValue(null);

    const deleted = await sendResponseDelete(queryClient, ['a', 'b']);

    expect(deleted).toBe(true);
    expect(mockDeleteIdeas).toHaveBeenCalledTimes(1);
    expect(mockDeleteIdeas).toHaveBeenCalledWith(['a', 'b']);
    expect(mockInvalidate).toHaveBeenCalledWith(queryClient, ['a', 'b']);
  });

  it('reports a failed delete and leaves the list as it was', async () => {
    mockDeleteIdeas.mockRejectedValue(new Error('500'));

    const deleted = await sendResponseDelete(queryClient, ['a']);

    expect(deleted).toBe(false);
    expect(mockInvalidate).not.toHaveBeenCalled();
  });
});
