import { Multiloc } from 'typings';

import { ColorScheme } from '../_themed/colorSchemes';

export type Question = {
  id: string;
  questionMultiloc?: Multiloc;
  answerMultiloc?: Multiloc;
};

export interface ThemedFaqProps {
  eyebrowMultiloc?: Multiloc;
  titleMultiloc?: Multiloc;
  // The heading's last words, highlighted in the theme's style.
  titleHighlightMultiloc?: Multiloc;
  questions?: Question[];
  // Unset: the theme's default, so a theme change moves the widget with it.
  colorScheme?: ColorScheme;
}
