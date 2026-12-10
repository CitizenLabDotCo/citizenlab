import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { UserComponent, useEditor } from '@craftjs/core';
import { Multiloc } from 'typings';

import { ImpactStatsScope } from 'api/impact_stats/types';
import useImpactStats from 'api/impact_stats/useImpactStats';
import { toImpactStatsProblem } from 'api/impact_stats/utils';

import useHasCustomFont from 'hooks/useHasCustomFont';
import useLocalize from 'hooks/useLocalize';
import useWidgetTheme from 'hooks/useWidgetTheme';

import { BUILDER_CONTENT_MAX_WIDTH } from 'components/admin/ContentBuilder/constants';
import useCraftComponentDefaultPadding from 'components/admin/ContentBuilder/useCraftComponentDefaultPadding';
import useWidgetPageScope from 'components/admin/ContentBuilder/useWidgetPageScope';

import { useIntl } from 'utils/cl-intl';

import { toColorScheme } from '../_themed/colorSchemes';
import { getThemeFonts } from '../_themed/fonts';
import { useWidgetPalette } from '../_themed/palette';
import WidgetPlaceholder from '../WidgetPlaceholder';

import BuilderNotice from './BuilderNotice';
import {
  FIGURE_LABELS,
  isOfferedFor,
  liveValue,
  resolveScope,
  toStats,
} from './figures';
import ImpactStatsView from './ImpactStatsView';
import { ViewStat } from './layout';
import messages from './messages';
import Settings from './Settings';
import useStatusTitles from './Settings/useStatusTitles';
import { ThemedImpactStatsProps } from './types';

// Only asked for while the real scope is not known yet, and then not sent.
const PLATFORM: ImpactStatsScope = { scope_type: 'platform' };

// Every public builder must resolve this widget: a saved layout naming a widget its builder
// does not know fails to load. Visitors see nothing when the figures cannot be shown; the
// builder says why.
const ThemedImpactStats: UserComponent<ThemedImpactStatsProps> = ({
  eyebrowMultiloc,
  titleMultiloc,
  titleHighlightMultiloc,
  footnoteMultiloc,
  scopeType,
  scopeId,
  stats,
  colorScheme,
}) => {
  const widgetTheme = useWidgetTheme();
  const palette = useWidgetPalette();
  const hasCustomFont = useHasCustomFont();
  const padding = useCraftComponentDefaultPadding();
  const pageScope = useWidgetPageScope();
  const localize = useLocalize();
  const { formatMessage, formatNumber } = useIntl();
  const { enabled: inEditor } = useEditor((state) => ({
    enabled: state.options.enabled,
  }));
  const text = (multiloc?: Multiloc) =>
    (multiloc && localize(multiloc)) || undefined;

  const scope = resolveScope(pageScope, scopeType, scopeId);
  const allStats = toStats(stats);
  const needsFigures = allStats.some((stat) => stat.source === 'live');
  // A status count with no label of its own is named after its status.
  const statusTitles = useStatusTitles(
    allStats.some(
      (stat) =>
        stat.source === 'live' &&
        stat.figure === 'inputs_by_status' &&
        !text(stat.labelMultiloc)
    )
  );
  const {
    data: figures,
    error,
    isLoading,
  } = useImpactStats({
    scope: scope.status === 'ready' ? scope.scope : PLATFORM,
    enabled: needsFigures && scope.status === 'ready',
  });

  if (!palette || scope.status === 'loading') return null;
  if (needsFigures && isLoading) return null;

  // A failed refresh keeps the figures already shown.
  const problem = error && !figures ? toImpactStatsProblem(error) : undefined;
  const shownScopeType =
    scope.status === 'ready' ? scope.scope.scope_type : undefined;
  const attributes = figures?.data.attributes;

  const viewStats = allStats.flatMap((stat): ViewStat[] => {
    if (stat.source === 'typed') {
      return [
        {
          key: stat.id,
          figure: formatNumber(stat.value),
          suffix: stat.suffix || undefined,
          label: text(stat.labelMultiloc),
          subline: text(stat.sublineMultiloc),
        },
      ];
    }
    if (
      !attributes ||
      !shownScopeType ||
      !isOfferedFor(stat.figure, shownScopeType)
    ) {
      return [];
    }
    return [
      {
        key: stat.id,
        figure: formatNumber(liveValue(stat, attributes)),
        suffix: stat.suffix || undefined,
        label:
          text(stat.labelMultiloc) ??
          (stat.figure === 'inputs_by_status'
            ? text(statusTitles?.[stat.statusCode])
            : undefined) ??
          formatMessage(FIGURE_LABELS[stat.figure]),
        subline: text(stat.sublineMultiloc),
      },
    ];
  });

  const blocked = needsFigures && (scope.status === 'unpicked' || !!problem);

  const content = blocked ? (
    inEditor && <BuilderNotice scope={scope} problem={problem} />
  ) : viewStats.length === 0 ? (
    inEditor && (
      <WidgetPlaceholder iconName="chart-bar">
        {formatMessage(
          // Stats that all drop out are figures the page's project does not count.
          allStats.length > 0 ? messages.noCountedStats : messages.noStats
        )}
      </WidgetPlaceholder>
    )
  ) : (
    <ImpactStatsView
      widgetTheme={widgetTheme}
      palette={palette}
      colorScheme={toColorScheme(colorScheme, widgetTheme)}
      fonts={getThemeFonts(widgetTheme, hasCustomFont)}
      eyebrow={text(eyebrowMultiloc)}
      title={text(titleMultiloc)}
      titleHighlight={text(titleHighlightMultiloc)}
      footnote={text(footnoteMultiloc)}
      stats={viewStats}
    />
  );
  if (!content) return null;

  return (
    <Box
      data-cy="e2e-themed-impact-stats"
      maxWidth={BUILDER_CONTENT_MAX_WIDTH}
      margin="0 auto"
      px={padding}
    >
      {content}
    </Box>
  );
};

ThemedImpactStats.craft = {
  related: {
    settings: Settings,
  },
  custom: {
    title: messages.impactStatsTitle,
  },
};

export const themedImpactStatsTitle = messages.impactStatsTitle;

export default ThemedImpactStats;
