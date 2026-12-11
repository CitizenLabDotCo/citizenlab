import { ViewBase } from '../_themed/view';

// A question as drawn, its texts in the visitor's language.
export type ViewQuestion = {
  key: string;
  question: string;
  answer?: string;
};

export type LayoutProps = ViewBase & {
  eyebrow?: string;
  title?: string;
  titleHighlight?: string;
  questions: ViewQuestion[];
};
