import { Multiloc } from 'typings';

import { ColorScheme } from '../_themed/colorSchemes';

export type Step = {
  id: string;
  titleMultiloc?: Multiloc;
  textMultiloc?: Multiloc;
};

export interface ThemedHowItWorksProps {
  eyebrowMultiloc?: Multiloc;
  titleMultiloc?: Multiloc;
  // The heading's last words, highlighted in the theme's style.
  titleHighlightMultiloc?: Multiloc;
  steps?: Step[];
  // Unset: the theme's default, so a theme change moves the widget with it.
  colorScheme?: ColorScheme;
}
