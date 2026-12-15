import { countFilterParams, countRange, parseCountFilter } from './countFilter';

describe('parseCountFilter', () => {
  it('reads "above" or "below" from the URL, as a number or text', () => {
    expect(parseCountFilter(5, undefined)).toEqual({
      comparison: 'above',
      count: 5,
    });
    expect(parseCountFilter(undefined, '3')).toEqual({
      comparison: 'below',
      count: 3,
    });
    expect(parseCountFilter(0, undefined)).toEqual({
      comparison: 'above',
      count: 0,
    });
  });

  it('ignores values that are no count, and "below 0"', () => {
    expect(parseCountFilter(undefined, undefined)).toBeUndefined();
    expect(parseCountFilter('many', undefined)).toBeUndefined();
    expect(parseCountFilter(2.5, undefined)).toBeUndefined();
    expect(parseCountFilter(-1, undefined)).toBeUndefined();
    expect(parseCountFilter(undefined, 0)).toBeUndefined();
  });
});

describe('countFilterParams', () => {
  it('sets one URL value and clears the other', () => {
    expect(countFilterParams({ comparison: 'above', count: 5 })).toEqual({
      above: '5',
      below: undefined,
    });
    expect(countFilterParams({ comparison: 'below', count: 3 })).toEqual({
      above: undefined,
      below: '3',
    });
    expect(countFilterParams(undefined)).toEqual({
      above: undefined,
      below: undefined,
    });
  });
});

describe('countRange', () => {
  it('leaves the number itself out, as the API bounds include it', () => {
    expect(countRange({ comparison: 'above', count: 5 })).toEqual({
      from: 6,
      to: undefined,
    });
    expect(countRange({ comparison: 'below', count: 3 })).toEqual({
      from: undefined,
      to: 2,
    });
    expect(countRange(undefined)).toEqual({ from: undefined, to: undefined });
  });
});
