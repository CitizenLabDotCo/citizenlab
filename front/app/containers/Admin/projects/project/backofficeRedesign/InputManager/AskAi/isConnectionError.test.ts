import { HttpError } from 'utils/cl-react-query/fetcher';

import isConnectionError from './isConnectionError';

describe('isConnectionError', () => {
  it('reads a failed fetch or an ended session as a lost connection', () => {
    expect(isConnectionError(new TypeError('Failed to fetch'))).toBe(true);
    expect(isConnectionError(new HttpError('No valid JSON.', 401))).toBe(true);
  });

  it('reads a refusal of the platform as a failure', () => {
    expect(
      isConnectionError({ errors: { base: [{ error: 'no_analysis' }] } })
    ).toBe(false);
    expect(isConnectionError(new HttpError('No valid JSON.', 500))).toBe(false);
  });
});
