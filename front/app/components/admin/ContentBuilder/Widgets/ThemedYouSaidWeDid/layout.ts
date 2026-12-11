import { Size } from '../_themed/size';
import { ViewBase } from '../_themed/view';

// A pair as drawn, its texts in the visitor's language.
export type ViewPair = {
  key: string;
  quote?: string;
  who?: string;
  response?: string;
};

export type LayoutProps = ViewBase & {
  title?: string;
  titleHighlight?: string;
  responseLabel?: string;
  pairs: ViewPair[];
};

// Friendly and Civic: three pairs side by side, two or four in two columns, one across the
// whole width. On a medium widget only three pairs share a row (two and one), as the design
// does.
export const pairColumns = (count: number, size: Size) => {
  if (size === 'desktop') return count === 3 ? 3 : Math.min(count, 2);
  if (size === 'tablet' && count === 3) return 2;
  return 1;
};
