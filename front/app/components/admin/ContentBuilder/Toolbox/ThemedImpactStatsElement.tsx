import React from 'react';

import { MessageDescriptor } from 'react-intl';

import useAppConfigurationLocales, {
  createMultiloc,
} from 'hooks/useAppConfigurationLocales';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import ThemedImpactStats, {
  themedImpactStatsTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats';
import {
  DEFAULT_SUBLINES,
  FIGURE_LABELS,
} from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/figures';
import impactStatsMessages from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/messages';
import {
  Metric,
  Stat,
} from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/types';

import { useIntl } from 'utils/cl-intl';
import useFormatMessageWithLocale from 'utils/cl-intl/useFormatMessageWithLocale';

// The design's default figures, each with its default sub-line.
const DEFAULT_FIGURES: Metric[] = [
  'participants',
  'ideas',
  'projects_open',
  'inputs_accepted',
];

const ThemedImpactStatsElement = () => {
  const { formatMessage } = useIntl();
  const formatMessageWithLocale = useFormatMessageWithLocale();
  const appConfigurationLocales = useAppConfigurationLocales();

  // A dragged widget keeps the props it had when the toolbox rendered, so the prefilled
  // texts must be ready in every language first.
  if (!appConfigurationLocales || !formatMessageWithLocale) return null;

  const toMultiloc = (message: MessageDescriptor) =>
    createMultiloc(appConfigurationLocales, (locale) =>
      formatMessageWithLocale(locale, message)
    );

  const defaultStats: Stat[] = DEFAULT_FIGURES.map((figure) => {
    const subline = DEFAULT_SUBLINES[figure];
    return {
      figure,
      labelMultiloc: toMultiloc(FIGURE_LABELS[figure]),
      sublineMultiloc: subline && toMultiloc(subline),
    };
  });

  return (
    <DraggableElement
      id="e2e-draggable-themed-impact-stats"
      component={
        <ThemedImpactStats
          eyebrowMultiloc={toMultiloc(impactStatsMessages.defaultEyebrow)}
          titleMultiloc={toMultiloc(impactStatsMessages.defaultTitle2)}
          titleHighlightMultiloc={toMultiloc(
            impactStatsMessages.defaultTitleHighlight2
          )}
          footnoteMultiloc={toMultiloc(impactStatsMessages.defaultFootnote)}
          stats={defaultStats}
        />
      }
      icon="chart-bar"
      label={formatMessage(themedImpactStatsTitle)}
    />
  );
};

export default ThemedImpactStatsElement;
