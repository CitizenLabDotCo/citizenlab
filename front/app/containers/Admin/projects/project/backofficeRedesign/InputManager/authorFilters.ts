import { IdeaAuthorParameters } from 'api/ideas/types';

import { Option } from './OptionList';

/**
 * "No answer" for Gender or Place of residence: in the URL (e.g.
 * `gender=_blank,female`), in the selected options and as the counts' key.
 * The API reads it as an empty value, `author_custom_<id>[]=`.
 */
export const NO_ANSWER = '_blank';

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

/**
 * The ids of the gender, domicile and birthyear registration fields, enabled
 * or not, when the user can see them.
 */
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

// The years to pick from, latest first, back to 1900: the earliest year
// registration accepts.
export const birthyearOptions = (now = new Date()) => {
  const thisYear = now.getFullYear();
  return Array.from({ length: thisYear - 1899 }, (_, i) => thisYear - i);
};

/**
 * A field's options, each with its count of inputs, then "No answer": the
 * inputs whose author left the field empty.
 */
export const answerOptions = (
  options: { key: string; label: string }[],
  counts: Record<string, number> | undefined,
  noAnswerLabel: string
): Option[] => [
  ...options.map(({ key, label }) => ({
    value: key,
    label,
    count: counts?.[key],
  })),
  { value: NO_ANSWER, label: noAnswerLabel, count: counts?.[NO_ANSWER] },
];

/** Whether the URL filters on any of the author's registration answers. */
export const hasAuthorFilters = ({
  gender,
  domicile,
  birthyear,
}: AuthorFilters) => gender.length > 0 || domicile.length > 0 || !!birthyear;

/**
 * Only the filters on known fields: one on a field that is not (yet) known is
 * not applied, so it counts as no filter anywhere.
 */
export const knownAuthorFilters = (
  fieldIds: AuthorFieldIds,
  { gender, domicile, birthyear }: AuthorFilters
): AuthorFilters => ({
  gender: fieldIds.gender ? gender : [],
  domicile: fieldIds.domicile ? domicile : [],
  birthyear: fieldIds.birthyear ? birthyear : undefined,
});

// The API's value for each answer: null (sent as an empty value) for "No
// answer", OR-combined with the options.
const answerValues = (answers: string[]) =>
  answers.map((answer) => (answer === NO_ANSWER ? null : answer));

/**
 * The API params of the filters on the author's registration answers. A field
 * that is not known is left out, even if the URL names it.
 */
export const authorParams = (
  fieldIds: AuthorFieldIds,
  { gender, domicile, birthyear }: AuthorFilters
): IdeaAuthorParameters => {
  const params: IdeaAuthorParameters = {};

  if (fieldIds.gender && gender.length > 0) {
    params[`author_custom_${fieldIds.gender}`] = answerValues(gender);
  }
  if (fieldIds.domicile && domicile.length > 0) {
    params[`author_custom_${fieldIds.domicile}`] = answerValues(domicile);
  }
  if (fieldIds.birthyear && birthyear) {
    params[`author_custom_${fieldIds.birthyear}_from`] = birthyear.from;
    params[`author_custom_${fieldIds.birthyear}_to`] = birthyear.to;
  }

  return params;
};
