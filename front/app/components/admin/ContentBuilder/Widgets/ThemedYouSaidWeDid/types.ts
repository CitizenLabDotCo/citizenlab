import { Multiloc } from 'typings';

import { ColorScheme } from '../_themed/colorSchemes';

export type Pair = {
  id: string;
  quoteMultiloc?: Multiloc;
  // Who said it.
  whoMultiloc?: Multiloc;
  // What the city did.
  responseMultiloc?: Multiloc;
};

export interface ThemedYouSaidWeDidProps {
  titleMultiloc?: Multiloc;
  // The heading's last words, highlighted in the theme's style.
  titleHighlightMultiloc?: Multiloc;
  // The label above every response, such as "The city responded".
  responseLabelMultiloc?: Multiloc;
  pairs?: Pair[];
  // Unset: the theme's default, so a theme change moves the widget with it.
  colorScheme?: ColorScheme;
}
