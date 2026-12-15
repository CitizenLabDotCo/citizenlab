import { isInputDatePreset, publishedSince } from './inputDate';

describe('publishedSince', () => {
  const now = new Date(2026, 11, 15, 14, 30);

  it.each([
    ['last_7_days', new Date(2026, 11, 8)],
    ['last_30_days', new Date(2026, 10, 15)],
    ['last_3_months', new Date(2026, 8, 15)],
    ['last_year', new Date(2025, 11, 15)],
  ] as const)('starts %s at the start of that day', (preset, start) => {
    expect(publishedSince(preset, now)).toBe(start.toISOString());
  });
});

describe('isInputDatePreset', () => {
  it('accepts only the presets', () => {
    expect(isInputDatePreset('last_30_days')).toBe(true);
    expect(isInputDatePreset('last_2_days')).toBe(false);
    expect(isInputDatePreset(undefined)).toBe(false);
  });
});
