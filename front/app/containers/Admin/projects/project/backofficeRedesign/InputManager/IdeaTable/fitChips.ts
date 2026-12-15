export interface ChipFit {
  // The chips shown whole, from the first; the rest fold into "+N".
  shown: number;
  // The first chip alone doesn't fit: it is cut with "…".
  isCut: boolean;
}

/**
 * How many chips of one line fit a cell: each chip whole while it fits, the
 * rest folded into a "+N" chip. The first chip always shows, cut if need be.
 *
 * @param widths Each chip's natural width, in order.
 * @param available The cell's width.
 * @param gap The space between two chips.
 * @param moreWidth The width of the "+N" chip, at its widest.
 */
export const fitChips = (
  widths: number[],
  available: number,
  gap: number,
  moreWidth: number
): ChipFit => {
  const widthOf = (count: number) =>
    widths.slice(0, count).reduce((sum, width) => sum + width, 0) +
    gap * Math.max(count - 1, 0);

  if (widthOf(widths.length) <= available) {
    return { shown: widths.length, isCut: false };
  }

  for (let shown = widths.length - 1; shown >= 1; shown--) {
    if (widthOf(shown) + gap + moreWidth <= available) {
      return { shown, isCut: false };
    }
  }

  return { shown: Math.min(widths.length, 1), isCut: true };
};
