import relativeDay from './relativeDay';

const now = new Date(2026, 11, 9, 15, 0);

describe('relativeDay', () => {
  it('names the days of the last week', () => {
    expect(relativeDay(new Date(2026, 11, 9, 8, 0), 'en', now)).toBe('Today');
    expect(relativeDay(new Date(2026, 11, 8, 23, 0), 'en', now)).toBe(
      'Yesterday'
    );
    expect(relativeDay(new Date(2026, 11, 7, 9, 0), 'en', now)).toBe(
      '2 days ago'
    );
  });

  it('gives the date of older days, with the year from another year', () => {
    expect(relativeDay(new Date(2026, 10, 28), 'en-GB', now)).toBe('28 Nov');
    expect(relativeDay(new Date(2025, 10, 28), 'en-GB', now)).toBe(
      '28 Nov 2025'
    );
  });
});
