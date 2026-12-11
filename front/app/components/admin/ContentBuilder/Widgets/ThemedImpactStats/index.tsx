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

import { useIntl } from 'utils/cl-intl';

import { toColorScheme } from '../_themed/colorSchemes';
import { getThemeFonts } from '../_themed/fonts';
import { useWidgetPalette } from '../_themed/palette';
import WidgetPlaceholder from '../WidgetPlaceholder';

import { FIGURE_LABELS, liveValue, toStats } from './figures';
import ImpactStatsView from './ImpactStatsView';
import { ViewStat } from './layout';
import messages from './messages';
import Settings from './Settings';
import useStatusTitles from './Settings/useStatusTitles';
import { ThemedImpactStatsProps } from './types';

// The figures are always the whole platform's, whatever page the widget is on.
const PLATFORM: ImpactStatsScope = { scope_type: 'platform' };

// Every public builder must resolve this widget: a saved layout naming a widget its builder
// does not know fails to load. Visitors see nothing when the figures cannot be shown; the
// builder says why.
const ThemedImpactStats: UserComponent<ThemedImpactStatsProps> = ({
  eyebrowMultiloc,
  titleMultiloc,
  titleHighlightMultiloc,
  footnoteMultiloc,
  stats,
  colorScheme,
}) => {
  const widgetTheme = useWidgetTheme();
  const palette = useWidgetPalette();
  const hasCustomFont = useHasCustomFont();
  const padding = useCraftComponentDefaultPadding();
  const localize = useLocalize();
  const { formatMessage, formatNumber } = useIntl();
  const { enabled: inEditor } = useEditor((state) => ({
    enabled: state.options.enabled,
  }));
  const text = (multiloc?: Multiloc) =>
    (multiloc && localize(multiloc)) || undefined;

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
    scope: PLATFORM,
    enabled: needsFigures,
  });

  if (!palette) return null;
  if (needsFigures && isLoading) return null;

  // A failed refresh keeps the figures already shown.
  const problem = error && !figures ? toImpactStatsProblem(error) : undefined;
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
    if (!attributes) return [];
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

  // Why visitors do not see the widget, said in the builder only.
  const content = problem ? (
    inEditor && (
      <WidgetPlaceholder iconName="alert-circle" variant="error">
        {formatMessage(
          problem === 'feature_off' ? messages.featureOff : messages.failed
        )}
      </WidgetPlaceholder>
    )
  ) : viewStats.length === 0 ? (
    inEditor && (
      <WidgetPlaceholder iconName="chart-bar">
        {formatMessage(messages.noStats)}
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
