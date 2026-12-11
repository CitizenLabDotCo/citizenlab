import { LinkTarget } from '../_themed/link';
import { ViewBase } from '../_themed/view';

// The photo as drawn, its texts in the visitor's language.
export type ViewImage = { url: string; alt: string; caption?: string };

export type ViewLink = { label: string; target: LinkTarget };

export type LayoutProps = ViewBase & {
  image?: ViewImage;
  eyebrow?: string;
  quote: string;
  name?: string;
  role?: string;
  paragraph?: string;
  link?: ViewLink;
};
