import { QueryClient } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import phasesKeys from 'api/phases/keys';

import createQueryClientWrapper from 'utils/testUtils/queryClientWrapper';
import { renderHook, waitFor, act } from 'utils/testUtils/rtl';

import { reportsData } from './__mocks__/_mockServer';
import useUpdateReport from './useUpdateReport';

const apiPath = '*reports/:id';

const server = setupServer(
  http.patch(apiPath, () => {
    return HttpResponse.json({ data: reportsData[0] }, { status: 200 });
  })
);

describe('useUpdateReport', () => {
  beforeAll(() => server.listen());
  afterAll(() => server.close());

  it('mutates data correctly', async () => {
    const { result } = renderHook(() => useUpdateReport(), {
      wrapper: createQueryClientWrapper(),
    });

    act(() => {
      result.current.mutate({
        id: '1',
        visible: false,
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data).toEqual(reportsData[0]);
  });

  it('refreshes phase lists, since they show whether the report is public', async () => {
    server.use(
      http.patch(apiPath, () =>
        HttpResponse.json(
          {
            data: {
              ...reportsData[0],
              relationships: {
                ...reportsData[0].relationships,
                phase: { data: { id: 'phaseId', type: 'phase' } },
              },
            },
          },
          { status: 200 }
        )
      )
    );
    const invalidate = jest.spyOn(QueryClient.prototype, 'invalidateQueries');

    const { result } = renderHook(() => useUpdateReport(), {
      wrapper: createQueryClientWrapper(),
    });
    act(() => result.current.mutate({ id: '1', visible: true }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: phasesKeys.lists() });
    invalidate.mockRestore();
  });

  it('returns error correctly', async () => {
    server.use(
      http.patch(apiPath, () => {
        return HttpResponse.json(null, { status: 500 });
      })
    );

    const { result } = renderHook(() => useUpdateReport(), {
      wrapper: createQueryClientWrapper(),
    });

    act(() => {
      result.current.mutate({
        id: '1',
        visible: false,
      });
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeDefined();
  });
});
