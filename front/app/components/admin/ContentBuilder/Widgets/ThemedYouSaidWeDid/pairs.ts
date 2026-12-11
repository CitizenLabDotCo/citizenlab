import { optionalMultiloc, toListItems } from '../_themed/props';

import { Pair } from './types';

// The design's list sizes.
export const MIN_PAIRS = 1;
export const MAX_PAIRS = 4;

export const toPairs = (value: unknown): Pair[] =>
  toListItems(value, MAX_PAIRS, (item, id) => ({
    id,
    quoteMultiloc: optionalMultiloc(item.quoteMultiloc),
    whoMultiloc: optionalMultiloc(item.whoMultiloc),
    responseMultiloc: optionalMultiloc(item.responseMultiloc),
  }));
