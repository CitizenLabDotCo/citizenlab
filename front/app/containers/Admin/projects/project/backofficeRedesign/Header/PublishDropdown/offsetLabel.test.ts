import offsetLabel from './offsetLabel';

describe('offsetLabel', () => {
  it('gives the offset in summer time for a date in summer', () => {
    expect(
      offsetLabel('Europe/Brussels', new Date('2027-07-15T10:00:00Z'), 'UTC')
    ).toBe('GMT+2');
  });

  it('gives the offset in winter time for a date in winter', () => {
    expect(
      offsetLabel('Europe/Brussels', new Date('2026-12-15T10:00:00Z'), 'UTC')
    ).toBe('GMT+1');
  });

  it('shows nothing when the admin is in the same offset at that date', () => {
    expect(
      offsetLabel(
        'Europe/Brussels',
        new Date('2027-07-15T10:00:00Z'),
        'Europe/Paris'
      )
    ).toBeUndefined();
  });
});
