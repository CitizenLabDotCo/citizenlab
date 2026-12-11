import { optionalMultiloc, toListItems, toPercent } from '../_themed/props';
import { Size } from '../_themed/size';

import { Ambition } from './types';

// The design's list sizes.
export const MIN_AMBITIONS = 3;
export const MAX_AMBITIONS = 5;

export const toAmbitions = (value: unknown): Ambition[] =>
  toListItems(value, MAX_AMBITIONS, (item, id) => ({
    id,
    titleMultiloc: optionalMultiloc(item.titleMultiloc),
    descriptionMultiloc: optionalMultiloc(item.descriptionMultiloc),
    statusMultiloc: optionalMultiloc(item.statusMultiloc),
    progress: toPercent(item.progress),
  }));

// How many of twelve columns each card spans, as Friendly and Civic lay them out: four across,
// three across for three, three then two for five. On a tablet two across for four, else
// one column, as on a phone.
export const cardSpans = (count: number, size: Size): number[] =>
  Array.from({ length: count }, (_item, index) => {
    if (size === 'phone') return 12;
    if (size === 'tablet') return count === 4 ? 6 : 12;
    if (count === 3) return 4;
    if (count === 5) return index < 3 ? 4 : 6;
    return 3;
  });
