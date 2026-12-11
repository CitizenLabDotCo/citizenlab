import { MAX_AMBITIONS, cardSpans, toAmbitions } from './ambitions';

describe('toAmbitions', () => {
  it('keeps the texts of an ambition and clamps its progress', () => {
    expect(
      toAmbitions([
        { id: 'a', titleMultiloc: { en: 'Carbon neutral' }, progress: 140 },
      ])
    ).toEqual([
      {
        id: 'a',
        titleMultiloc: { en: 'Carbon neutral' },
        descriptionMultiloc: undefined,
        statusMultiloc: undefined,
        progress: 100,
      },
    ]);
  });

  it(`keeps at most ${MAX_AMBITIONS} ambitions`, () => {
    const stored = Array.from({ length: 7 }, (_item, index) => ({
      id: `a${index}`,
    }));
    expect(toAmbitions(stored)).toHaveLength(MAX_AMBITIONS);
  });
});

describe('cardSpans', () => {
  it('puts four across, three across for three, and three then two for five', () => {
    expect(cardSpans(4, 'desktop')).toEqual([3, 3, 3, 3]);
    expect(cardSpans(3, 'desktop')).toEqual([4, 4, 4]);
    expect(cardSpans(5, 'desktop')).toEqual([4, 4, 4, 6, 6]);
  });

  it('puts four two across on a tablet, other counts in one column', () => {
    expect(cardSpans(4, 'tablet')).toEqual([6, 6, 6, 6]);
    expect(cardSpans(3, 'tablet')).toEqual([12, 12, 12]);
    expect(cardSpans(5, 'phone')).toEqual([12, 12, 12, 12, 12]);
  });
});
