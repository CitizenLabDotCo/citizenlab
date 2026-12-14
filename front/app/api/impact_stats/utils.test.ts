import { getRefetchDelay } from './utils';

describe('getRefetchDelay', () => {
  const counts = (dataUpdateCount: number, errorUpdateCount = 0) => ({
    dataUpdateCount,
    errorUpdateCount,
  });

  it('asks again while the figures are being counted, at most twice', () => {
    expect(getRefetchDelay({ refreshing: true, ...counts(1) })).toBe(5000);
    expect(getRefetchDelay({ refreshing: true, ...counts(2) })).toBe(5000);
    expect(getRefetchDelay({ refreshing: true, ...counts(3) })).toBe(false);
  });

  it('counts failed asks, so a failing endpoint is not asked forever', () => {
    expect(getRefetchDelay({ refreshing: true, ...counts(1, 1) })).toBe(5000);
    expect(getRefetchDelay({ refreshing: true, ...counts(1, 2) })).toBe(false);
  });

  it('does not ask again for fresh figures', () => {
    expect(getRefetchDelay({ refreshing: false, ...counts(1) })).toBe(false);
    expect(getRefetchDelay({ refreshing: undefined, ...counts(0) })).toBe(
      false
    );
  });
});
