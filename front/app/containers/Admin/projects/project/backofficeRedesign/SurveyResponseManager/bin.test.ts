import { daysLeft } from './bin';

describe('daysLeft', () => {
  const now = Date.parse('2026-12-03T12:00:00Z');

  it('counts the whole days left', () => {
    expect(daysLeft('2027-01-02T12:00:00Z', now)).toBe(30);
    expect(daysLeft('2026-12-05T11:00:00Z', now)).toBe(1);
  });

  it('is 0 in the last day and after it', () => {
    expect(daysLeft('2026-12-03T20:00:00Z', now)).toBe(0);
    expect(daysLeft('2026-12-01T12:00:00Z', now)).toBe(0);
  });
});
