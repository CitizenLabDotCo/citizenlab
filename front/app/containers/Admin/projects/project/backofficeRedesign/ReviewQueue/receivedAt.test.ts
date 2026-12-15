import receivedAt from './receivedAt';

const now = new Date(2026, 11, 9, 15, 0);

describe('receivedAt', () => {
  it('gives today and yesterday with the 24-hour time', () => {
    expect(receivedAt(new Date(2026, 11, 9, 9, 12), 'en', now)).toBe(
      'Today, 09:12'
    );
    expect(receivedAt(new Date(2026, 11, 8, 18, 40), 'en', now)).toBe(
      'Yesterday, 18:40'
    );
  });

  it('gives the date of older days, day first, with the year from another year', () => {
    expect(receivedAt(new Date(2026, 11, 7, 9, 0), 'en', now)).toBe('7 Dec');
    expect(receivedAt(new Date(2026, 10, 28, 9, 0), 'en', now)).toBe('28 Nov');
    expect(receivedAt(new Date(2025, 10, 28, 9, 0), 'en', now)).toBe(
      '28 Nov 2025'
    );
  });
});
