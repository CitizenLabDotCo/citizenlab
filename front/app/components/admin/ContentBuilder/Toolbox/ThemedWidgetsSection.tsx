import React from 'react';

import { MessageDescriptor } from 'react-intl';
import { v4 as uuidv4 } from 'uuid';

import useAppConfigurationLocales, {
  createMultiloc,
} from 'hooks/useAppConfigurationLocales';
import useFeatureFlag from 'hooks/useFeatureFlag';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import Section from 'components/admin/ContentBuilder/Toolbox/Section';
import ThemedDivider from 'components/admin/ContentBuilder/Widgets/ThemedDivider';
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

// Shared by the four public builders' toolboxes. Only adding widgets depends on the feature: a
// stored one still renders when it is off, but live figures are not counted then, so an Impact
// stats widget with one shows nothing.
const ThemedWidgetsSection = () => {
  const { formatMessage } = useIntl();
  const themedWidgetsEnabled = useFeatureFlag({ name: 'themed_widgets' });
  const formatMessageWithLocale = useFormatMessageWithLocale();
  const appConfigurationLocales = useAppConfigurationLocales();

  // A dragged widget keeps the props it had when the toolbox rendered, so the prefilled
  // texts must be ready in every language first.
  if (
    !themedWidgetsEnabled ||
    !appConfigurationLocales ||
    !formatMessageWithLocale
  ) {
    return null;
  }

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
    <Section>
      <DraggableElement
        id="e2e-draggable-themed-divider"
        component={<ThemedDivider />}
        icon="minus"
        label={formatMessage(ThemedDivider.craft.custom.title)}
      />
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
    </Section>
  );
};

export default ThemedWidgetsSection;
