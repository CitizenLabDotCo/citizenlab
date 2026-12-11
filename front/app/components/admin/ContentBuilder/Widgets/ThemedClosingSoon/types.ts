import { Multiloc } from 'typings';

import { ColorScheme } from '../_themed/colorSchemes';

export interface ThemedClosingSoonProps {
  labelMultiloc?: Multiloc;
  // Unset: the platform's soonest closing open project.
  projectId?: string;
  textMultiloc?: Multiloc;
  // Empty: the participation method's own, such as "Take the survey".
  buttonLabelMultiloc?: Multiloc;
  // Unset: the theme's default, so a theme change moves the widget with it.
  colorScheme?: ColorScheme;
}
