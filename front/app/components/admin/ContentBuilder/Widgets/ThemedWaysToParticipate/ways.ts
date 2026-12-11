import {
  optionalMultiloc,
  optionalString,
  toListItems,
} from '../_themed/props';

import { Way } from './types';

// The design's list sizes.
export const MIN_WAYS = 3;
export const MAX_WAYS = 6;

export const toWays = (value: unknown): Way[] =>
  toListItems(value, MAX_WAYS, (item, id) => ({
    id,
    titleMultiloc: optionalMultiloc(item.titleMultiloc),
    textMultiloc: optionalMultiloc(item.textMultiloc),
    url: optionalString(item.url),
  }));
