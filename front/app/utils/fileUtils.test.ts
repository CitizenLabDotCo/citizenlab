import { convertUrlToUploadFile } from './fileUtils';
import { reportError } from './loggingUtils';

jest.mock('./loggingUtils', () => ({ reportError: jest.fn() }));

describe('convertUrlToUploadFile', () => {
  const originalFetch = global.fetch;
  const fetchMock = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    fetchMock.mockResolvedValue({ blob: () => Promise.resolve(new Blob()) });
    global.fetch = fetchMock;
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('returns null without fetching or reporting an error when there is no url', async () => {
    const result = await convertUrlToUploadFile(
      undefined as unknown as string
    );

    expect(result).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(reportError).not.toHaveBeenCalled();
  });
});

describe('convertUrlToUploadFile with other missing or present urls', () => {
  const originalFetch = global.fetch;
  const fetchMock = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    fetchMock.mockResolvedValue({ blob: () => Promise.resolve(new Blob()) });
    global.fetch = fetchMock;
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it.each([null, ''])(
    'returns null without fetching or reporting an error for %p',
    async (url) => {
      const result = await convertUrlToUploadFile(url);

      expect(result).toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(reportError).not.toHaveBeenCalled();
    }
  );

  it('still fetches and converts a present url', async () => {
    const result = await convertUrlToUploadFile(
      'https://example.com/images/photo.png',
      'file-id'
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result?.filename).toBe('photo.png');
    expect(result?.id).toBe('file-id');
    expect(result?.remote).toBe(true);
  });
});
