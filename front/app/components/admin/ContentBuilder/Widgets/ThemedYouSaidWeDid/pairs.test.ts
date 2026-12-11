import { MAX_PAIRS, toPairs } from './pairs';

describe('toPairs', () => {
  it('keeps the texts of a pair and drops the ones that are not multilocs', () => {
    expect(
      toPairs([
        {
          id: 'a',
          quoteMultiloc: { en: 'More benches' },
          whoMultiloc: 'A resident',
          responseMultiloc: { en: 'Benches installed' },
        },
      ])
    ).toEqual([
      {
        id: 'a',
        quoteMultiloc: { en: 'More benches' },
        whoMultiloc: undefined,
        responseMultiloc: { en: 'Benches installed' },
      },
    ]);
  });

  it(`keeps at most ${MAX_PAIRS} pairs`, () => {
    const stored = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));
    expect(toPairs(stored)).toHaveLength(MAX_PAIRS);
  });
});
