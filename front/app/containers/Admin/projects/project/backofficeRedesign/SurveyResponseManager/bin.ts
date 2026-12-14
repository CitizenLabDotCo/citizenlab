const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days until a response in the bin is deleted for good, never below 0. */
export const daysLeft = (restorableUntil: string, now = Date.now()) =>
  Math.max(0, Math.floor((Date.parse(restorableUntil) - now) / DAY_MS));
