import {
  authorParams,
  birthyearOptions,
  birthyearRangeParams,
  enabledAuthorFilters,
  hasAuthorFilters,
  parseBirthyearRange,
} from './authorFilters';

const NO_FILTERS = { gender: [], domicile: [] };
const FIELD_IDS = { gender: 'g', domicile: 'd', birthyear: 'b' };

describe('parseBirthyearRange', () => {
  it('reads either bound, as a number or as text', () => {
    expect(parseBirthyearRange(1960, undefined)).toEqual({
      from: 1960,
      to: undefined,
    });
    expect(parseBirthyearRange(undefined, '1980')).toEqual({
      from: undefined,
      to: 1980,
    });
  });

  it('is no filter without a whole year', () => {
    expect(parseBirthyearRange(undefined, undefined)).toBeUndefined();
    expect(parseBirthyearRange('soon', 19.5)).toBeUndefined();
  });
});

describe('birthyearRangeParams', () => {
  it('clears a bound set to Any', () => {
    expect(birthyearRangeParams({ from: 1960 })).toEqual({
      from: '1960',
      to: undefined,
    });
    expect(birthyearRangeParams(undefined)).toEqual({
      from: undefined,
      to: undefined,
    });
  });
});

describe('birthyearOptions', () => {
  it('lists the years from this one back to 1900, as registration accepts', () => {
    const years = birthyearOptions(new Date(2026, 11, 15));

    expect(years[0]).toBe(2026);
    expect(years[years.length - 1]).toBe(1900);
    expect(years).toHaveLength(127);
  });
});

describe('authorParams', () => {
  it('names each field by its id', () => {
    expect(
      authorParams(FIELD_IDS, {
        gender: ['female', 'unspecified'],
        domicile: ['somewhere_else'],
        birthyear: { from: 1960, to: 1980 },
      })
    ).toEqual({
      author_custom_g: ['female', 'unspecified'],
      author_custom_d: ['somewhere_else'],
      author_custom_b_from: 1960,
      author_custom_b_to: 1980,
    });
  });

  it('leaves out a bound set to Any', () => {
    expect(
      authorParams(FIELD_IDS, { ...NO_FILTERS, birthyear: { to: 1980 } })
    ).toEqual({ author_custom_b_from: undefined, author_custom_b_to: 1980 });
  });

  it('leaves out the fields the platform has not enabled', () => {
    expect(
      authorParams(
        {},
        {
          gender: ['female'],
          domicile: ['somewhere_else'],
          birthyear: { from: 1960 },
        }
      )
    ).toEqual({});
  });

  it('sends nothing without a filter', () => {
    expect(authorParams(FIELD_IDS, NO_FILTERS)).toEqual({});
  });
});

describe('hasAuthorFilters', () => {
  it('is true for any answer or bound', () => {
    expect(hasAuthorFilters(NO_FILTERS)).toBe(false);
    expect(hasAuthorFilters({ ...NO_FILTERS, gender: ['female'] })).toBe(true);
    expect(
      hasAuthorFilters({ ...NO_FILTERS, domicile: ['somewhere_else'] })
    ).toBe(true);
    expect(hasAuthorFilters({ ...NO_FILTERS, birthyear: { to: 1980 } })).toBe(
      true
    );
  });
});

describe('enabledAuthorFilters', () => {
  const filters = {
    gender: ['female'],
    domicile: ['somewhere_else'],
    birthyear: { from: 1960 },
  };

  it('keeps the filters on enabled fields', () => {
    expect(enabledAuthorFilters(FIELD_IDS, filters)).toEqual(filters);
  });

  it('drops a filter on a field that is unknown or not enabled', () => {
    expect(enabledAuthorFilters({}, filters)).toEqual(NO_FILTERS);
    expect(enabledAuthorFilters({ domicile: 'd' }, filters)).toEqual({
      gender: [],
      domicile: ['somewhere_else'],
      birthyear: undefined,
    });
  });
});
