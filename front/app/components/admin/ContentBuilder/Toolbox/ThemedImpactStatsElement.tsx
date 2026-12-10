import React from 'react';

import { MessageDescriptor } from 'react-intl';
import { v4 as uuidv4 } from 'uuid';

import useAppConfigurationLocales, {
  createMultiloc,
} from 'hooks/useAppConfigurationLocales';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import ThemedImpactStats, {
  themedImpactStatsTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats';
import { FIGURE_LABELS } from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/figures';
import impactStatsMessages from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/messages';
import { LiveStat } from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/types';

import { useIntl } from 'utils/cl-intl';
import useFormatMessageWithLocale from 'utils/cl-intl/useFormatMessageWithLocale';

// Figures every scope counts, so the prefilled widget shows on any page, each with a
// sub-line in the design's voice.
const DEFAULT_FIGURES = [
  {
    figure: 'participants',
    subline: impactStatsMessages.defaultSublineParticipants,
  },
  { figure: 'ideas', subline: impactStatsMessages.defaultSublineIdeas },
  { figure: 'comments', subline: impactStatsMessages.defaultSublineComments },
  {
    figure: 'events_held',
    subline: impactStatsMessages.defaultSublineEventsHeld,
  },
] as const;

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

  const defaultStats: LiveStat[] = DEFAULT_FIGURES.map(
    ({ figure, subline }) => ({
      id: uuidv4(),
      source: 'live',
      figure,
      labelMultiloc: toMultiloc(FIGURE_LABELS[figure]),
      sublineMultiloc: toMultiloc(subline),
    })
  );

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
          scopeType="platform"
          stats={defaultStats}
        />
      }
      icon="chart-bar"
      label={formatMessage(themedImpactStatsTitle)}
    />
  );
};

export default ThemedImpactStatsElement;
