import { Multiloc } from 'typings';

import { ColorScheme } from '../_themed/colorSchemes';
import { ThemedImage } from '../_themed/props';

export interface ThemedLeaderPortraitProps {
  // A cleared image is null.
  image?: ThemedImage | null;
  alt?: Multiloc;
  captionMultiloc?: Multiloc;
  eyebrowMultiloc?: Multiloc;
  quoteMultiloc?: Multiloc;
  nameMultiloc?: Multiloc;
  roleMultiloc?: Multiloc;
  paragraphMultiloc?: Multiloc;
  linkLabelMultiloc?: Multiloc;
  // Checked when drawn: only http(s) and mailto addresses become a link.
  linkUrl?: string;
  // Unset: the theme's default, so a theme change moves the widget with it.
  colorScheme?: ColorScheme;
}
