import { Size } from '../_themed/size';
import { ViewBase } from '../_themed/view';

// A step as drawn, its texts in the visitor's language.
export type ViewStep = {
  key: string;
  title?: string;
  text?: string;
};

export type LayoutProps = ViewBase & {
  eyebrow?: string;
  title?: string;
  titleHighlight?: string;
  steps: ViewStep[];
};

// Side by side on a wide widget; on a medium one two and one, as the design does.
export const stepColumns = (count: number, size: Size) =>
  size === 'desktop' ? count : size === 'tablet' ? Math.min(count, 2) : 1;
