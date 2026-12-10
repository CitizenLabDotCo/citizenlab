import { Multiloc } from 'typings';

import { isStatusCode } from '../figures';
import { StatusCode } from '../types';

const filled = (multiloc: Multiloc) =>
  Object.entries(multiloc).filter(([, text]) => !!text);

// Every text the label has is the default's: one admins left untranslated still counts.
const matchesDefault = (label: Multiloc, defaultLabel: Multiloc) =>
  filled(label).every(([locale, text]) => defaultLabel[locale] === text);

// When a stat's figure or status changes, its label follows only while the admin has not
// written one of their own: an empty label, or the previous figure's default.
export const nextLabel = (
  current: Multiloc | undefined,
  previousDefault: Multiloc | undefined,
  nextDefault: Multiloc
): Multiloc => {
  if (!current || filled(current).length === 0) return nextDefault;
  if (previousDefault && matchesDefault(current, previousDefault)) {
    return nextDefault;
  }
  return current;
};

// Ideation and proposals both have a `proposed` status, and the count covers both; the first
// list given (ideation) names it.
export const titlesByCode = (
  ...statusLists: { code: string; title: Multiloc }[][]
): Partial<Record<StatusCode, Multiloc>> => {
  const titles: Partial<Record<StatusCode, Multiloc>> = {};
  statusLists.flat().forEach(({ code, title }) => {
    if (isStatusCode(code) && !titles[code]) titles[code] = title;
  });
  return titles;
};
