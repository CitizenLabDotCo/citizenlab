// Limits on how many options a multiple choice question accepts. A maximum
// of 0 or no maximum means there is no limit, as in the validation schema.
// The map pin limit in MapField/multiPointUtils reads maximum_select_count the
// same way: change both together.

export const isSelectionFull = (count: number, max?: number | null) =>
  !!max && count >= max;

// At a maximum of 1 a new pick replaces the current one, like a radio
// button. An answer saved with more picks, before the maximum was lowered,
// is reduced by taking options off instead, so no pick is lost unasked.
const replacesPick = (selected: unknown[], max?: number | null) =>
  max === 1 && selected.length === 1;

// Whether an unselected option can't be picked.
export const isOptionLocked = <T>(
  selected: T[],
  option: T,
  max?: number | null
) =>
  !selected.includes(option) &&
  !replacesPick(selected, max) &&
  isSelectionFull(selected.length, max);

// The selection after clicking an option. Taking an option off is always
// allowed, so an answer saved over the limit can come back under it.
export const toggleSelection = <T>(
  selected: T[],
  option: T,
  max?: number | null
) => {
  if (selected.includes(option)) {
    return selected.filter((value) => value !== option);
  }
  if (replacesPick(selected, max)) return [option];
  if (isSelectionFull(selected.length, max)) return selected;
  return [...selected, option];
};
