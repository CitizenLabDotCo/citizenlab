import { fluidValue } from '../_themed/fluid';
import { Size } from '../_themed/size';
import { ViewBase } from '../_themed/view';

// A stat as drawn: every text already localised and the number formatted.
export type ViewStat = {
  key: string;
  figure: string;
  label?: string;
  subline?: string;
};

export type ViewTexts = {
  eyebrow?: string;
  title?: string;
  titleHighlight?: string;
  footnote?: string;
};

export type LayoutProps = ViewBase &
  ViewTexts & {
    stats: ViewStat[];
  };

// Friendly and Civic put the stats side by side on a wide widget; on a medium one four stats
// make two rows and fewer stack.
export const statColumns = (count: number, size: Size) => {
  if (size === 'desktop') return count;
  if (size === 'tablet' && count === 4) return 2;
  return 1;
};

// A character's width against the font size: the theme fonts measure 0.49 to 0.53 a
// character (commas included), and a platform's own font may be a little wider.
const DIGIT_WIDTH = 0.55;

type FigureSizing = {
  // The share of a card's width, set so that four figures on a 1,200px widget are the
  // design's size.
  share: number;
  min: number;
  // With one or two figures the cards are wide, and the share alone would be far larger
  // than the design ever draws.
  max: number;
};

// Every figure in a widget takes one size, worked out from the width of a card in the
// list, so fewer figures are drawn larger. It shrinks if the longest figure would not fit.
export const figureSize = ({
  listWidth,
  columns,
  gap,
  padding,
  row,
  sizing,
  stats,
}: {
  // The measured width of the list of cards; 0 before it is measured.
  listWidth: number;
  columns: number;
  gap: number;
  // A card's own padding on either side.
  padding: number;
  // The figure shares the card's width with its label.
  row: boolean;
  sizing: FigureSizing;
  stats: ViewStat[];
}) => {
  if (listWidth === 0) return `${sizing.min}px`;

  const card = (listWidth - (columns - 1) * gap) / columns;
  const proportional = fluidValue(sizing.min, sizing.share, sizing.max, card);
  const room = (card - 2 * padding) * (row ? 0.5 : 1);
  const longest = Math.max(...stats.map(({ figure }) => figure.length));
  return `${Math.min(proportional, room / (longest * DIGIT_WIDTH))}px`;
};
