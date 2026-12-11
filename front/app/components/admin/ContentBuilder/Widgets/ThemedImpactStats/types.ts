import { Multiloc } from 'typings';

import { ImpactStatsCount } from 'api/impact_stats/types';

import { ColorScheme } from '../_themed/colorSchemes';

// The figures an admin can tick. Inputs accepted is the endpoint's count for the accepted
// status.
export type Metric = Exclude<ImpactStatsCount, 'proposals'> | 'inputs_accepted';

export type Stat = {
  figure: Metric;
  labelMultiloc?: Multiloc;
  sublineMultiloc?: Multiloc;
};

export interface ThemedImpactStatsProps {
  eyebrowMultiloc?: Multiloc;
  titleMultiloc?: Multiloc;
  // The heading's last words, highlighted in the theme's style.
  titleHighlightMultiloc?: Multiloc;
  footnoteMultiloc?: Multiloc;
  stats?: Stat[];
  // Unset: the theme's default, so a theme change moves the widget with it.
  colorScheme?: ColorScheme;
}
