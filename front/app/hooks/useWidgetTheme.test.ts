import { toWidgetTheme } from './useWidgetTheme';

describe('toWidgetTheme', () => {
  it('keeps a known theme', () => {
    expect(toWidgetTheme('calm')).toBe('calm');
    expect(toWidgetTheme('civic')).toBe('civic');
  });

  it('falls back to friendly for a missing or unknown theme', () => {
    expect(toWidgetTheme(undefined)).toBe('friendly');
    expect(toWidgetTheme(null)).toBe('friendly');
    expect(toWidgetTheme('magazine')).toBe('friendly');
    expect(toWidgetTheme('toString')).toBe('friendly');
  });
});
