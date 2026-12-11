import {
  optionalMultiloc,
  optionalString,
  toListItems,
  toImage,
  toPercent,
} from './props';

describe('optionalMultiloc', () => {
  it('keeps a multiloc', () => {
    expect(optionalMultiloc({ en: 'Our impact' })).toEqual({
      en: 'Our impact',
    });
  });

  it.each([
    ['a nested object', { en: {} }],
    ['a string', 'Our impact'],
    ['null', null],
  ])('drops %s', (_name, value) => {
    expect(optionalMultiloc(value)).toBe(undefined);
  });
});

describe('optionalString', () => {
  it('keeps a string', () => {
    expect(optionalString('https://example.com')).toBe('https://example.com');
  });

  it.each([
    ['an empty string', ''],
    ['a number', 3],
    ['undefined', undefined],
  ])('drops %s', (_name, value) => {
    expect(optionalString(value)).toBe(undefined);
  });
});

describe('toListItems', () => {
  const read = (item: Record<string, unknown>, id: string) => ({
    id,
    title: optionalString(item.title),
  });

  it('keeps the stored ids and reads each item', () => {
    expect(
      toListItems(
        [
          { id: 'a', title: 'First' },
          { id: 'b', title: 7 },
        ],
        4,
        read
      )
    ).toEqual([
      { id: 'a', title: 'First' },
      { id: 'b', title: undefined },
    ]);
  });

  it('gives an item without an id one from its place, the same every time', () => {
    const stored = [{ id: 'a' }, { title: 'No id' }];
    const first = toListItems(stored, 4, read);
    const second = toListItems(stored, 4, read);

    expect(first[1].id).toBe('item-1');
    expect(second[1].id).toBe(first[1].id);
  });

  it('drops items that are not records', () => {
    expect(toListItems(['text', null, [1], { id: 'a' }], 4, read)).toEqual([
      { id: 'a', title: undefined },
    ]);
  });

  it('cuts the list to its maximum', () => {
    const stored = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(toListItems(stored, 2, read).map(({ id }) => id)).toEqual([
      'a',
      'b',
    ]);
  });

  it('reads a value that is not a list as an empty list', () => {
    expect(toListItems({ id: 'a' }, 4, read)).toEqual([]);
  });
});

describe('toPercent', () => {
  it('keeps a whole percentage', () => {
    expect(toPercent(48)).toBe(48);
  });

  it('clamps to 0 to 100 and rounds', () => {
    expect(toPercent(140)).toBe(100);
    expect(toPercent(-5)).toBe(0);
    expect(toPercent(33.6)).toBe(34);
  });

  it('reads a number typed as text, and anything else as 0', () => {
    expect(toPercent('62')).toBe(62);
    expect(toPercent('')).toBe(0);
    expect(toPercent('abc')).toBe(0);
    expect(toPercent(undefined)).toBe(0);
    expect(toPercent(Number.NaN)).toBe(0);
  });
});

describe('toImage', () => {
  it('keeps an image with a url', () => {
    expect(
      toImage({ dataCode: 'abc', imageUrl: 'https://x.org/a.jpg' })
    ).toEqual({ dataCode: 'abc', imageUrl: 'https://x.org/a.jpg' });
  });

  it('gives null for a cleared or malformed image', () => {
    expect(toImage(null)).toBeNull();
    expect(toImage({})).toBeNull();
    expect(toImage({ dataCode: 'abc' })).toBeNull();
    expect(toImage(['https://x.org/a.jpg'])).toBeNull();
  });
});
