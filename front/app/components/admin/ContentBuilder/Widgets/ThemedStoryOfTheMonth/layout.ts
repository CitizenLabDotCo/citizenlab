import { LinkTarget } from '../_themed/link';
import { ViewBase } from '../_themed/view';

export type ViewLink = { label: string; target: LinkTarget };

export type LayoutProps = ViewBase & {
  eyebrow?: string;
  quote?: string;
  who?: string;
  changeLabel?: string;
  change?: string;
  link?: ViewLink;
};
