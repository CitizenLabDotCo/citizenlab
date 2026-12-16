import { getLastCheckedAt } from './util';

describe('getLastCheckedAt', () => {
  it('counts a failed check, so polling still stops when checks keep failing', () => {
    expect(getLastCheckedAt({ dataUpdatedAt: 100, errorUpdatedAt: 900 })).toBe(
      900
    );
  });

  it('uses the last successful check when it is the latest', () => {
    expect(getLastCheckedAt({ dataUpdatedAt: 900, errorUpdatedAt: 0 })).toBe(
      900
    );
  });
});
