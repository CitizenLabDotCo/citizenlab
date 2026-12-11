import { Multiloc } from 'typings';

import { ColorScheme } from '../_themed/colorSchemes';

export interface ThemedStoryOfTheMonthProps {
  eyebrowMultiloc?: Multiloc;
  quoteMultiloc?: Multiloc;
  whoMultiloc?: Multiloc;
  // The label of the box, such as "What changed".
  changeLabelMultiloc?: Multiloc;
  changeMultiloc?: Multiloc;
  linkLabelMultiloc?: Multiloc;
  // Checked when drawn: only http(s) and mailto addresses become a link.
  linkUrl?: string;
  // Unset: the theme's default, so a theme change moves the widget with it.
  colorScheme?: ColorScheme;
}
