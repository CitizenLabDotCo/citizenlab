import { toBrandStyle } from './useBrandStyle';

describe('toBrandStyle', () => {
  it('keeps a known style', () => {
    expect(toBrandStyle('friendly')).toBe('friendly');
    expect(toBrandStyle('magazine')).toBe('magazine');
  });

  it('falls back to editorial for a missing or unknown style', () => {
    expect(toBrandStyle(undefined)).toBe('editorial');
    expect(toBrandStyle(null)).toBe('editorial');
    expect(toBrandStyle('brutalist')).toBe('editorial');
    expect(toBrandStyle('toString')).toBe('editorial');
  });
});
