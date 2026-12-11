import { Multiloc } from 'typings';

import { ColorScheme } from '../_themed/colorSchemes';

export type Way = {
  id: string;
  titleMultiloc?: Multiloc;
  textMultiloc?: Multiloc;
  // Checked when drawn: only http(s) and mailto addresses make the item a link.
  url?: string;
};

export interface ThemedWaysToParticipateProps {
  eyebrowMultiloc?: Multiloc;
  titleMultiloc?: Multiloc;
  // The heading's last words, highlighted in the theme's style.
  titleHighlightMultiloc?: Multiloc;
  ways?: Way[];
  // Unset: the theme's default, so a theme change moves the widget with it.
  colorScheme?: ColorScheme;
}
