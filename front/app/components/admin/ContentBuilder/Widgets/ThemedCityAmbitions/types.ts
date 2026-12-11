import { Multiloc } from 'typings';

import { ColorScheme } from '../_themed/colorSchemes';

export type Ambition = {
  id: string;
  titleMultiloc?: Multiloc;
  descriptionMultiloc?: Multiloc;
  // Free text, such as "On track".
  statusMultiloc?: Multiloc;
  // 0 to 100.
  progress: number;
};

export interface ThemedCityAmbitionsProps {
  eyebrowMultiloc?: Multiloc;
  titleMultiloc?: Multiloc;
  // The heading's last words, highlighted in the theme's style.
  titleHighlightMultiloc?: Multiloc;
  introMultiloc?: Multiloc;
  ambitions?: Ambition[];
  footnoteMultiloc?: Multiloc;
  // Unset: the theme's default, so a theme change moves the widget with it.
  colorScheme?: ColorScheme;
}
