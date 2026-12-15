export type Comparison = 'above' | 'below';

// "Above 5" or "Below 3", as the number of reactions or comments.
export interface CountFilter {
  comparison: Comparison;
  count: number;
}

export const isComparison = (value: unknown): value is Comparison =>
  value === 'above' || value === 'below';

// Nothing is below 0, so "Below" starts at 1.
export const minCount = (comparison: Comparison) =>
  comparison === 'below' ? 1 : 0;

const asCount = (value: unknown) => {
  const count = typeof value === 'string' ? Number(value) : value;
  return typeof count === 'number' && Number.isInteger(count)
    ? count
    : undefined;
};

/** The filter in the URL, as `<name>_above` or `<name>_below`. */
export const parseCountFilter = (
  above: unknown,
  below: unknown
): CountFilter | undefined => {
  const aboveCount = asCount(above);
  if (aboveCount !== undefined && aboveCount >= minCount('above')) {
    return { comparison: 'above', count: aboveCount };
  }

  const belowCount = asCount(below);
  if (belowCount !== undefined && belowCount >= minCount('below')) {
    return { comparison: 'below', count: belowCount };
  }

  return undefined;
};

/** The URL values, both set so the other one is cleared. */
export const countFilterParams = (filter: CountFilter | undefined) => ({
  above: filter?.comparison === 'above' ? String(filter.count) : undefined,
  below: filter?.comparison === 'below' ? String(filter.count) : undefined,
});

/**
 * The API's bounds, which include the number itself: "Above 5" is 6 or more,
 * "Below 3" is 2 or fewer.
 */
export const countRange = (filter: CountFilter | undefined) => ({
  from: filter?.comparison === 'above' ? filter.count + 1 : undefined,
  to: filter?.comparison === 'below' ? filter.count - 1 : undefined,
});
