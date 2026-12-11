import { ReactNode } from 'react';

import { LinkTarget } from '../_themed/link';
import { ViewBase } from '../_themed/view';

export type LayoutProps = ViewBase & {
  label?: string;
  // How long the phase stays open; none for a phase with no end date.
  timeLeft?: ReactNode;
  title: string;
  text?: string;
  buttonLabel: string;
  target: LinkTarget;
};
