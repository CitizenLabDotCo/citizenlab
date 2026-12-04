import { toWidgetTheme } from './useWidgetTheme';

describe('toWidgetTheme', () => {
  it('keeps a known theme', () => {
    expect(toWidgetTheme('friendly')).toBe('friendly');
    expect(toWidgetTheme('magazine')).toBe('magazine');
  });

  it('falls back to editorial for a missing or unknown theme', () => {
    expect(toWidgetTheme(undefined)).toBe('editorial');
    expect(toWidgetTheme(null)).toBe('editorial');
    expect(toWidgetTheme('brutalist')).toBe('editorial');
    expect(toWidgetTheme('toString')).toBe('editorial');
  });
});
