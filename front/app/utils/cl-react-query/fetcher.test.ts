import { captureMessage } from '@sentry/react';

import { queryClient } from 'utils/cl-react-query/queryClient';
import { reportError } from 'utils/loggingUtils';

import fetcher, { HttpError } from './fetcher';

const baseDataArray = {
  data: [
    { id: 1, type: 'resource' },
    { id: 2, type: 'resource' },
  ],
};

const baseDataObject = {
  data: { id: 1, type: 'resource' },
};

const baseErrorObject = { errors: [{ error: 'error' }] };

let mockStatus = 200;
let mockOk = true;
let mockDataObject: any = baseDataObject;

global.fetch = jest.fn(() =>
  Promise.resolve({
    status: mockStatus,
    statusText: 'OK',
    ok: mockOk,
    json: () => Promise.resolve(mockDataObject),
  } as Response)
);

// The mock fn is created inside the factory and read back off the mocked
// module. Assigning to an outer `let` from the factory would throw: jest
// hoists `jest.mock` above the imports, so the factory runs while `./fetcher`
// is still being imported — before the declaration is initialised.
jest.mock('utils/cl-react-query/queryClient', () => ({
  queryClient: { setQueryData: jest.fn() },
}));

const mockSetQueryData = queryClient.setQueryData as jest.Mock;

jest.mock('utils/loggingUtils', () => ({
  reportError: jest.fn(),
  baseReportTags: () => ({}),
}));
const mockReportError = jest.mocked(reportError);

const mockSetTags = jest.fn();
const mockSetContext = jest.fn();
const mockSetFingerprint = jest.fn();
jest.mock('@sentry/react', () => ({
  captureMessage: jest.fn(),
  withScope: (callback: (scope: unknown) => void) =>
    callback({
      setTags: mockSetTags,
      setContext: mockSetContext,
      setFingerprint: mockSetFingerprint,
    }),
}));
const mockCaptureMessage = jest.mocked(captureMessage);

beforeEach(() => {
  mockReportError.mockClear();
  mockCaptureMessage.mockClear();
  mockSetTags.mockClear();
  mockSetContext.mockClear();
  mockSetFingerprint.mockClear();
});

describe('fetcher', () => {
  describe('GET', () => {
    it('works correctly with a GET request with single resource', async () => {
      const result = await fetcher({ path: '/path', action: 'get' });

      expect(result).toEqual(baseDataObject);
    });

    it('works correctly with a GET request for collection of resources', async () => {
      mockDataObject = baseDataArray;

      const result = await fetcher({ path: '/path', action: 'get' });

      expect(result).toEqual(baseDataArray);

      // setQueryData is called with the correct query keys
      expect(mockSetQueryData).toHaveBeenCalledTimes(2);
      expect(mockSetQueryData).toHaveBeenNthCalledWith(
        1,
        [{ operation: 'item', type: 'resource', parameters: { id: 1 } }],
        expect.anything()
      );
      expect(mockSetQueryData).toHaveBeenNthCalledWith(
        2,
        [{ operation: 'item', type: 'resource', parameters: { id: 2 } }],
        expect.anything()
      );
    });

    it('works correctly with a GET request for collection of resources when cache optimization is disabled', async () => {
      mockDataObject = baseDataArray;

      const result = await fetcher({
        path: '/path',
        action: 'get',
        cacheIndividualItems: false,
      });

      expect(result).toEqual(baseDataArray);

      // setQueryData is called with the correct query keys
      expect(mockSetQueryData).toHaveBeenCalledTimes(0);
    });

    it('works correctly with a GET request on error', async () => {
      mockStatus = 404;
      mockOk = false;
      mockDataObject = baseErrorObject;

      let thrownError: typeof baseErrorObject | undefined;

      try {
        await fetcher({ path: '/path', action: 'get' });
      } catch (error) {
        thrownError = error;
      }

      expect(thrownError).toEqual(baseErrorObject);
    });

    it('throws an HttpError with the status when an error has no JSON body', async () => {
      jest.mocked(global.fetch).mockResolvedValueOnce({
        status: 404,
        ok: false,
        json: () => Promise.reject(new SyntaxError('Unexpected end of JSON')),
      } as Response);

      const request = fetcher({ path: '/path', action: 'get' });

      await expect(request).rejects.toBeInstanceOf(HttpError);
      await expect(request).rejects.toHaveProperty('status', 404);
    });

    it('throws an HttpError with status 504 on a gateway timeout', async () => {
      jest.mocked(global.fetch).mockResolvedValueOnce({
        status: 504,
        ok: false,
        json: () => Promise.reject(new SyntaxError('Unexpected token <')),
      } as Response);

      const request = fetcher({ path: '/path', action: 'post', body: {} });

      await expect(request).rejects.toBeInstanceOf(HttpError);
      await expect(request).rejects.toHaveProperty('status', 504);
    });

    it('reports a gateway timeout once, as one issue, with the request', async () => {
      jest.mocked(global.fetch).mockResolvedValueOnce({
        status: 504,
        ok: false,
        json: () => Promise.reject(new SyntaxError('Unexpected token <')),
      } as Response);

      await expect(
        fetcher({ path: '/path', action: 'post', body: {} })
      ).rejects.toBeInstanceOf(HttpError);
      expect(mockCaptureMessage).toHaveBeenCalledTimes(1);
      expect(mockCaptureMessage).toHaveBeenCalledWith('Gateway timeout');
      expect(mockSetFingerprint).toHaveBeenCalledWith(['Gateway timeout']);
      expect(mockSetTags).toHaveBeenCalledWith({
        http_status: 504,
        http_method: 'POST',
      });
      expect(mockSetContext).toHaveBeenCalledWith('api_request', {
        path: '/path',
      });
      expect(mockReportError).not.toHaveBeenCalled();
    });

    it('does not report a 404 for a missing record', async () => {
      const message = "Couldn't find Project with 'id'=\"1\"";
      jest.mocked(global.fetch).mockResolvedValueOnce({
        status: 404,
        ok: false,
        json: () => Promise.resolve(message),
      } as Response);

      await expect(fetcher({ path: '/path', action: 'get' })).rejects.toBe(
        message
      );
      expect(mockReportError).not.toHaveBeenCalled();
    });

    it('does not report a 404 for a missing record with a null body', async () => {
      jest.mocked(global.fetch).mockResolvedValueOnce({
        status: 404,
        ok: false,
        json: () => Promise.resolve(null),
      } as Response);

      await expect(
        fetcher({ path: '/users/missing-slug', action: 'get' })
      ).rejects.toBeDefined();
      expect(mockReportError).not.toHaveBeenCalled();
    });

    it.each([[''], [{}]])(
      'does not report a 404 for a missing record with an empty body (%j)',
      async (emptyBody) => {
        jest.mocked(global.fetch).mockResolvedValueOnce({
          status: 404,
          ok: false,
          json: () => Promise.resolve(emptyBody),
        } as Response);

        await expect(
          fetcher({ path: '/users/missing-slug', action: 'get' })
        ).rejects.toEqual(emptyBody);
        expect(mockReportError).not.toHaveBeenCalled();
      }
    );

    it('still reports a null body for a status other than 404', async () => {
      jest.mocked(global.fetch).mockResolvedValueOnce({
        status: 500,
        ok: false,
        json: () => Promise.resolve(null),
      } as Response);

      await expect(
        fetcher({ path: '/path', action: 'get' })
      ).rejects.toBeNull();
      expect(mockReportError).toHaveBeenCalledWith(null);
    });

    it('reports a 404 for an unknown route', async () => {
      const body = { status: 404, error: 'Not Found' };
      jest.mocked(global.fetch).mockResolvedValueOnce({
        status: 404,
        ok: false,
        json: () => Promise.resolve(body),
      } as Response);

      await expect(fetcher({ path: '/path', action: 'get' })).rejects.toEqual(
        body
      );
      expect(mockReportError).toHaveBeenCalledWith(body);
    });

    it('does not report a 401 or 404 without a JSON body', async () => {
      for (const status of [401, 404]) {
        jest.mocked(global.fetch).mockResolvedValueOnce({
          status,
          ok: false,
          json: () => Promise.reject(new SyntaxError('Unexpected end of JSON')),
        } as Response);

        await expect(
          fetcher({ path: '/path', action: 'get' })
        ).rejects.toBeInstanceOf(HttpError);
      }
      expect(mockCaptureMessage).not.toHaveBeenCalled();
    });

    it('reports any other status without a JSON body, with the status', async () => {
      jest.mocked(global.fetch).mockResolvedValueOnce({
        status: 413,
        ok: false,
        json: () => Promise.reject(new SyntaxError('Unexpected token <')),
      } as Response);

      await expect(
        fetcher({ path: '/path', action: 'get' })
      ).rejects.toBeInstanceOf(HttpError);
      expect(mockCaptureMessage).toHaveBeenCalledWith(
        'Unsupported case. No valid JSON.'
      );
      expect(mockSetTags).toHaveBeenCalledWith({
        http_status: 413,
        http_method: 'GET',
      });
      expect(mockSetFingerprint).toHaveBeenCalledWith([
        'Unsupported case. No valid JSON.',
      ]);
    });

    it('does not report a body that fails to arrive', async () => {
      jest.mocked(global.fetch).mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: () => Promise.reject(new TypeError('Load failed')),
      } as Response);

      await expect(
        fetcher({ path: '/path', action: 'get' })
      ).rejects.toBeInstanceOf(HttpError);
      expect(mockCaptureMessage).not.toHaveBeenCalled();
    });
  });
  describe('POST', () => {
    it('works correctly with a POST request', async () => {
      mockStatus = 200;
      mockDataObject = baseDataObject;
      mockOk = true;
      const result = await fetcher({
        path: '/path',
        action: 'post',
        body: baseDataObject,
      });

      expect(result).toEqual(baseDataObject);

      expect(mockSetQueryData).toHaveBeenNthCalledWith(
        1,
        [{ operation: 'item', type: 'resource', parameters: { id: 1 } }],
        expect.anything()
      );
    });
    it('works correctly with a POST request on error', async () => {
      mockStatus = 404;
      mockOk = false;
      mockDataObject = baseErrorObject;

      let thrownError: typeof baseErrorObject | undefined;

      try {
        await fetcher({
          path: '/path',
          action: 'post',
          body: baseDataObject,
        });
      } catch (error) {
        thrownError = error;
      }

      expect(thrownError).toEqual(baseErrorObject);
    });
  });
  describe('PATCH', () => {
    it('works correctly with a PATCH request', async () => {
      mockStatus = 200;
      mockDataObject = baseDataObject;
      mockOk = true;
      const result = await fetcher({
        path: '/path',
        action: 'patch',
        body: baseDataObject,
      });

      expect(result).toEqual(baseDataObject);

      expect(mockSetQueryData).toHaveBeenNthCalledWith(
        1,
        [{ operation: 'item', type: 'resource', parameters: { id: 1 } }],
        expect.anything()
      );
    });
    it('works correctly with a PATCH request on error', async () => {
      mockStatus = 404;
      mockOk = false;
      mockDataObject = baseErrorObject;

      let thrownError: typeof baseErrorObject | undefined;

      try {
        await fetcher({
          path: '/path',
          action: 'patch',
          body: baseDataObject,
        });
      } catch (error) {
        thrownError = error;
      }

      expect(thrownError).toEqual(baseErrorObject);
    });
  });
  describe('DELETE', () => {
    it('works correctly with a DELETE request', async () => {
      mockStatus = 200;
      mockDataObject = baseDataObject;
      mockOk = true;
      const result = await fetcher({
        path: '/path',
        action: 'delete',
      });

      expect(result).toEqual(null);
    });
    it('works correctly with a DELETE request on error', async () => {
      mockStatus = 404;
      mockOk = false;
      mockDataObject = baseErrorObject;

      let thrownError: typeof baseErrorObject | undefined;

      try {
        await fetcher({ path: '/path', action: 'delete' });
      } catch (error) {
        thrownError = error;
      }

      expect(thrownError).toEqual(baseErrorObject);
    });
  });

  it('passes keepalive on to fetch', async () => {
    mockStatus = 201;
    mockOk = true;
    mockDataObject = baseDataObject;

    await fetcher({ path: '/path', action: 'post', body: {}, keepalive: true });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ keepalive: true })
    );
  });
});
