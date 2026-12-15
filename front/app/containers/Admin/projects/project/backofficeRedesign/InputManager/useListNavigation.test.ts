import { ideaData } from 'api/ideas/__mocks__/_mockServer';
import { IIdeaData } from 'api/ideas/types';

import { act, renderHook, waitFor } from 'utils/testUtils/rtl';

import useListNavigation from './useListNavigation';

const idea = (id: string): IIdeaData => ({ ...ideaData[0], id });
const firstPage = ['a', 'b', 'c'].map(idea);
const secondPage = ['d', 'e'].map(idea);

const navigate = ({
  openIdeaId,
  ideas = firstPage,
  hasMore = true,
  loadMore = jest.fn(async () => [...firstPage, ...secondPage]),
  onOpen = jest.fn(),
}: {
  openIdeaId: string;
  ideas?: IIdeaData[];
  hasMore?: boolean;
  loadMore?: () => Promise<IIdeaData[] | undefined>;
  onOpen?: (ideaId: string) => void;
}) =>
  renderHook(() =>
    useListNavigation({
      openIdeaId,
      ideas,
      total: 5,
      hasMore,
      loadMore,
      onOpen,
    })
  ).result;

describe('useListNavigation', () => {
  it('counts the open input against the whole filtered list', () => {
    const result = navigate({ openIdeaId: 'b' });

    expect(result.current?.position).toBe(2);
    expect(result.current?.total).toBe(5);
  });

  it('steps to the neighbours already loaded', () => {
    const onOpen = jest.fn();
    const result = navigate({ openIdeaId: 'b', onOpen });

    result.current?.onPrevious?.();
    result.current?.onNext?.();

    expect(onOpen.mock.calls).toEqual([['a'], ['c']]);
  });

  it('loads the next page to step past the last loaded input', async () => {
    const onOpen = jest.fn();
    const loadMore = jest.fn(async () => [...firstPage, ...secondPage]);
    const result = navigate({ openIdeaId: 'c', loadMore, onOpen });

    await act(async () => {
      await result.current?.onNext?.();
    });

    expect(loadMore).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith('d');
  });

  it('has no next at the end of the list', () => {
    const result = navigate({
      openIdeaId: 'e',
      ideas: [...firstPage, ...secondPage],
      hasMore: false,
    });

    expect(result.current?.position).toBe(5);
    expect(result.current?.onNext).toBeUndefined();
    expect(result.current?.onPrevious).toBeDefined();
  });

  it('loads on until an input opened from a link is listed', async () => {
    const loadMore = jest.fn(async () => undefined);
    const result = navigate({ openIdeaId: 'e', loadMore });

    expect(result.current).toBeUndefined();
    await waitFor(() => expect(loadMore).toHaveBeenCalled());
  });
});
