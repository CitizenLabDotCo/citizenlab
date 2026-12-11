import { MAX_WAYS, toWays } from './ways';

describe('toWays', () => {
  it('keeps the texts and address of a way and drops what has the wrong type', () => {
    expect(
      toWays([
        { id: 'a', titleMultiloc: { en: 'Vote' }, textMultiloc: 'x', url: 3 },
      ])
    ).toEqual([
      {
        id: 'a',
        titleMultiloc: { en: 'Vote' },
        textMultiloc: undefined,
        url: undefined,
      },
    ]);
  });

  it(`keeps at most ${MAX_WAYS} ways`, () => {
    const stored = Array.from({ length: 8 }, (_item, index) => ({
      id: `w${index}`,
    }));
    expect(toWays(stored)).toHaveLength(MAX_WAYS);
  });
});
