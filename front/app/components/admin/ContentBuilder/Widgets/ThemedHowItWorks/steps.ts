import { optionalMultiloc, toListItems } from '../_themed/props';

import { Step } from './types';

// The design draws exactly three steps: they can be reordered, not added or removed.
export const STEP_COUNT = 3;

export const toSteps = (value: unknown): Step[] =>
  toListItems(value, STEP_COUNT, (item, id) => ({
    id,
    titleMultiloc: optionalMultiloc(item.titleMultiloc),
    textMultiloc: optionalMultiloc(item.textMultiloc),
  }));
