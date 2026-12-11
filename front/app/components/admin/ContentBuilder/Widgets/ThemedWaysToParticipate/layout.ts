import { CSSProperties } from 'react';

import { LinkTarget } from '../_themed/link';
import { Size } from '../_themed/size';
import { ViewBase } from '../_themed/view';

// A way as drawn, its texts in the visitor's language.
export type ViewWay = {
  key: string;
  number: string;
  title: string;
  text?: string;
  target: LinkTarget | null;
};

export type LayoutProps = ViewBase & {
  eyebrow?: string;
  title?: string;
  titleHighlight?: string;
  ways: ViewWay[];
};

type Part = 'number' | 'title' | 'text' | 'arrow';

// Where Friendly's and Civic's rows put their parts: on twelve columns when wide, eight on a
// tablet, four on a phone, as the design does.
export const rowGrid = (
  size: Size
): { columns: number; parts: Record<Part, CSSProperties> } => {
  if (size === 'desktop') {
    return {
      columns: 12,
      parts: {
        number: { gridColumn: '1 / 2', gridRow: 1 },
        title: { gridColumn: '2 / 8', gridRow: 1 },
        text: { gridColumn: '8 / 12', gridRow: 1 },
        arrow: { gridColumn: '12 / 13', gridRow: 1, justifySelf: 'end' },
      },
    };
  }
  if (size === 'tablet') {
    return {
      columns: 8,
      parts: {
        number: { gridColumn: '1 / 2', gridRow: 1 },
        title: { gridColumn: '2 / 7', gridRow: 1 },
        text: { gridColumn: '2 / 8', gridRow: 2 },
        arrow: { gridColumn: '8 / 9', gridRow: 1, justifySelf: 'end' },
      },
    };
  }
  return {
    columns: 4,
    parts: {
      number: { gridColumn: '1 / 3', gridRow: 1 },
      title: { gridColumn: '1 / -1', gridRow: 2 },
      text: { gridColumn: '1 / -1', gridRow: 3 },
      arrow: { gridColumn: '4 / 5', gridRow: 1, justifySelf: 'end' },
    },
  };
};

// Calm's cards: one column on a phone, two on a tablet, three when wide, four for exactly four.
export const cardColumns = (count: number, size: Size) =>
  size === 'phone' ? 1 : size === 'tablet' ? 2 : count === 4 ? 4 : 3;
