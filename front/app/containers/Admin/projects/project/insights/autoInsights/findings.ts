import { HeatmapLevel } from 'design-system/HeatmapCell';

// Below this, a difference is clear: it is unlikely to be chance.
const MAX_P_VALUE = 0.05;

interface Statistics {
  count: number;
  lift: number;
  p_value: number;
}

export const isClear = ({ p_value }: Statistics) => p_value <= MAX_P_VALUE;

/** Above or below average, when the difference is clear. */
export const heatmapLevel = (cell: Statistics): HeatmapLevel =>
  !isClear(cell) ? 'neutral' : cell.lift > 1 ? 'above' : 'below';

/** How much more or less than average, as a share: 0.57 for 57% more. */
export const changeFromAverage = (lift: number) => lift - 1;

// How a cell is named in the URL: the comparison outlines it.
export const cellKey = (tagId: string, binId: string) => `${tagId}:${binId}`;
