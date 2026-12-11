import { Multiloc } from 'typings';

import { ColorScheme } from '../_themed/colorSchemes';
import { ThemedImage } from '../_themed/props';

export interface ThemedLeaderLetterProps {
  // A cleared image is null.
  image?: ThemedImage | null;
  alt?: Multiloc;
  captionMultiloc?: Multiloc;
  eyebrowMultiloc?: Multiloc;
  // Drawn large: the letter's opening.
  letterMultiloc?: Multiloc;
  secondParagraphMultiloc?: Multiloc;
  nameMultiloc?: Multiloc;
  roleMultiloc?: Multiloc;
  // Unset: the theme's default, so a theme change moves the widget with it.
  colorScheme?: ColorScheme;
}
