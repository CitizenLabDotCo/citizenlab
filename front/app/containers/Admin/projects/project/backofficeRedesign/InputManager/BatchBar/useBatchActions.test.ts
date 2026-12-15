import { ideaData } from 'api/ideas/__mocks__/_mockServer';
import { IIdeaData } from 'api/ideas/types';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';

import { act, renderHook } from 'utils/testUtils/rtl';

import useBatchActions from './useBatchActions';

const mockAddUpdate = jest.fn();
const mockInvalidate = jest.fn();

jest.mock('api/idea_official_feedback/useAddIdeaOfficialFeedback', () => ({
  addIdeaOfficialFeedback: (body: { ideaId: string }) => mockAddUpdate(body),
}));
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
}));
// The bin and the input term read the phases, which these tests don't need.
jest.mock('api/phases/usePhase', () => () => ({ data: undefined }));
jest.mock('api/phases/usePhases', () => () => ({ data: undefined }));

const idea = (id: string): IIdeaData => ({ ...ideaData[0], id });

const postUpdate = async (ideas: IIdeaData[]) => {
  const onFeedback = jest.fn();
  const onUpdatePosted = jest.fn();
  const { result } = renderHook(() =>
    useBatchActions({
      ideas,
      inputTerm: 'idea',
      onFeedback,
      onDeleted: jest.fn(),
      onUpdatePosted,
    })
  );

  await act(() =>
    result.current.postOfficialUpdate(
      { en: 'Thanks' },
      { en: 'The city' },
      'batch-id'
    )
  );

  return { onFeedback, onUpdatePosted };
};

describe('useBatchActions postOfficialUpdate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('reports which inputs got the update when some fail', async () => {
    mockAddUpdate.mockImplementation(({ ideaId }: { ideaId: string }) =>
      ideaId === 'b' ? Promise.reject(new Error('503')) : Promise.resolve({})
    );

    const { onFeedback, onUpdatePosted } = await postUpdate([
      idea('a'),
      idea('b'),
      idea('c'),
    ]);

    expect(mockAddUpdate.mock.calls.map(([body]) => body.request_id)).toEqual([
      'batch-id',
      'batch-id',
      'batch-id',
    ]);
    expect(onUpdatePosted).toHaveBeenCalledWith(['a', 'c'], false);
    expect(onFeedback).toHaveBeenLastCalledWith({
      state: 'failed',
      message:
        'Could not post on 1 of 3. Those are still selected and your update is kept, so you can send it again.',
    });
  });

  it('reports every input when all got the update', async () => {
    mockAddUpdate.mockResolvedValue({});

    const { onUpdatePosted } = await postUpdate([idea('a'), idea('b')]);

    expect(onUpdatePosted).toHaveBeenCalledWith(['a', 'b'], true);
  });

  it('refreshes the filter counts, as a single update does', async () => {
    mockAddUpdate.mockResolvedValue({});

    await postUpdate([idea('a')]);

    expect(mockInvalidate).toHaveBeenCalledWith({
      queryKey: ideaFilterCountsKeys.items(),
    });
  });
});
