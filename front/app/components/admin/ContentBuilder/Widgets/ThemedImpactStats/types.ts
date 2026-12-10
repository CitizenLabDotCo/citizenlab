import { Multiloc } from 'typings';

import { InputStatusCode } from 'api/idea_statuses/types';
import { ImpactStatsCount } from 'api/impact_stats/types';

import { ColorScheme } from '../_themed/colorSchemes';

export type ScopeType = 'platform' | 'project' | 'folder' | 'space';

// `custom` is shared by every custom status, and prescreened inputs are not published, so
// their count is always 0.
export type StatusCode = Exclude<InputStatusCode, 'custom' | 'prescreening'>;

type StatTexts = {
  // Stable across reordering, so each stat keeps its own inputs in the settings.
  id: string;
  labelMultiloc?: Multiloc;
  sublineMultiloc?: Multiloc;
  // Drawn smaller after the number, such as "+". Not translated.
  suffix?: string;
};

export type LiveStat = StatTexts &
  (
    | { source: 'live'; figure: ImpactStatsCount }
    | { source: 'live'; figure: 'inputs_by_status'; statusCode: StatusCode }
  );

export type TypedStat = StatTexts & { source: 'typed'; value: number };

export type Stat = LiveStat | TypedStat;

export type LiveFigure = LiveStat['figure'];

export interface ThemedImpactStatsProps {
  eyebrowMultiloc?: Multiloc;
  titleMultiloc?: Multiloc;
  // Shown after the title, highlighted.
  titleHighlightMultiloc?: Multiloc;
  footnoteMultiloc?: Multiloc;
  // Ignored on a project's or folder's own pages, which always show that project or folder.
  scopeType?: ScopeType;
  scopeId?: string;
  stats?: Stat[];
  // Unset: the theme's default, so a theme change moves the widget with it.
  colorScheme?: ColorScheme;
}
