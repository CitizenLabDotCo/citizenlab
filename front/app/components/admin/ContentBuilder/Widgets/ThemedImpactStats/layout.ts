import styled from 'styled-components';

import { Surface } from '../_themed/colorSchemes';
import { ThemeFonts } from '../_themed/fonts';

// A stat as drawn: every text already localised and the number formatted.
export type ViewStat = {
  key: string;
  figure: string;
  suffix?: string;
  label?: string;
  subline?: string;
};

export type ViewTexts = {
  eyebrow?: string;
  title?: string;
  titleHighlight?: string;
  footnote?: string;
};

export type LayoutProps = ViewTexts & {
  // The colours of the combination the admin picked, or the theme's default.
  surface: Surface;
  fonts: ThemeFonts;
  // The widget's own width: the design's sizes and breakpoints follow it, not the window.
  width: number;
  stats: ViewStat[];
};

export type Size = 'phone' | 'tablet' | 'desktop';

// The design's breakpoints.
export const sizeOf = (width: number): Size =>
  width > 1000 ? 'desktop' : width > 600 ? 'tablet' : 'phone';

// Friendly and Civic put the stats side by side on a wide widget; on a medium one four stats
// make two rows and fewer stack.
export const statColumns = (count: number, size: Size) => {
  if (size === 'desktop') return count;
  if (size === 'tablet' && count === 4) return 2;
  return 1;
};

export const StatList = styled.ul<{ columns: number; columnGap: string }>`
  display: grid;
  grid-template-columns: repeat(${({ columns }) => columns}, minmax(0, 1fr));
  column-gap: ${({ columnGap }) => columnGap};
  margin: 0;
  padding: 0;
  list-style: none;
`;
