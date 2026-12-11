import { ViewBase } from '../_themed/view';

// The photo as drawn, its texts in the visitor's language.
export type ViewImage = { url: string; alt: string; caption?: string };

export type LayoutProps = ViewBase & {
  image?: ViewImage;
  eyebrow?: string;
  letter: string;
  secondParagraph?: string;
  name?: string;
  role?: string;
};
