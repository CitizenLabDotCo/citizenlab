import { IdeaAuthorParameters } from 'api/ideas/types';

// "From 1960 to 1980": a missing bound is "Any".
export interface BirthyearRange {
  from?: number;
  to?: number;
}

export interface AuthorFilters {
  gender: string[];
  domicile: string[];
  birthyear?: BirthyearRange;
}

/** The ids of the enabled gender, domicile and birthyear registration fields. */
export interface AuthorFieldIds {
  gender?: string;
  domicile?: string;
  birthyear?: string;
}

const asYear = (value: unknown) => {
  const year = typeof value === 'string' ? Number(value) : value;
  return typeof year === 'number' && Number.isInteger(year) ? year : undefined;
};

/** The range in the URL, as `birthyear_from` and `birthyear_to`. */
export const parseBirthyearRange = (
  from: unknown,
  to: unknown
): BirthyearRange | undefined => {
  const range = { from: asYear(from), to: asYear(to) };
  return range.from === undefined && range.to === undefined ? undefined : range;
};

/** The URL values, both set so a bound set to "Any" is cleared. */
export const birthyearRangeParams = (range: BirthyearRange | undefined) => ({
  from: range?.from === undefined ? undefined : String(range.from),
  to: range?.to === undefined ? undefined : String(range.to),
});

// The years to pick from, latest first, as in the AI analysis.
export const birthyearOptions = (now = new Date()) => {
  const thisYear = now.getFullYear();
  return Array.from({ length: thisYear - 1900 }, (_, i) => thisYear - i);
};

/**
 * The API params of the filters on the author's registration answers. A field
 * the platform has not enabled is left out, even if the URL names it.
 */
export const authorParams = (
  fieldIds: AuthorFieldIds,
  { gender, domicile, birthyear }: AuthorFilters
): IdeaAuthorParameters => {
  const params: IdeaAuthorParameters = {};

  if (fieldIds.gender && gender.length > 0) {
    params[`author_custom_${fieldIds.gender}`] = gender;
  }
  if (fieldIds.domicile && domicile.length > 0) {
    params[`author_custom_${fieldIds.domicile}`] = domicile;
  }
  if (fieldIds.birthyear && birthyear) {
    params[`author_custom_${fieldIds.birthyear}_from`] = birthyear.from;
    params[`author_custom_${fieldIds.birthyear}_to`] = birthyear.to;
  }

  return params;
};
