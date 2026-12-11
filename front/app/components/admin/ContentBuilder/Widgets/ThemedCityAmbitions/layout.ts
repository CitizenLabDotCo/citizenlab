import { ViewBase } from '../_themed/view';

// A commitment as drawn, its texts in the visitor's language.
export type ViewAmbition = {
  key: string;
  title: string;
  description?: string;
  status?: string;
  progress: number;
};

export type ViewTexts = {
  eyebrow?: string;
  title?: string;
  titleHighlight?: string;
  intro?: string;
  footnote?: string;
};

export type LayoutProps = ViewBase &
  ViewTexts & {
    ambitions: ViewAmbition[];
  };
