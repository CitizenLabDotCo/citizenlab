import React from 'react';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { DEFAULT_COLOR_SCHEMES } from 'components/admin/ContentBuilder/Widgets/_themed/colorSchemes';
import { getThemeFonts } from 'components/admin/ContentBuilder/Widgets/_themed/fonts';
import { WidgetPalette } from 'components/admin/ContentBuilder/Widgets/_themed/palette';
import { FIGURE_LABELS } from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/figures';
import ImpactStatsView from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/ImpactStatsView';
import impactStatsMessages from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/messages';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';

interface Props {
  palette: WidgetPalette;
  widgetTheme: WidgetTheme;
  hasCustomFont: boolean;
}

// The Impact stats widget with sample figures, in the colours and theme being edited. It
// asks for no figures, so it shows before anything is saved.
const ImpactStatsSample = ({ palette, widgetTheme, hasCustomFont }: Props) => {
  const { formatMessage, formatNumber } = useIntl();

  const stats = [
    {
      key: 'participants',
      figure: formatNumber(6838),
      label: formatMessage(FIGURE_LABELS.participants),
    },
    {
      key: 'projects_open',
      figure: formatNumber(10),
      label: formatMessage(FIGURE_LABELS.projects_open),
    },
    {
      key: 'ideas_and_votes',
      figure: formatNumber(2400),
      suffix: '+',
      label: formatMessage(messages.ideasAndVotes),
    },
  ];

  return (
    <ImpactStatsView
      widgetTheme={widgetTheme}
      palette={palette}
      colorScheme={DEFAULT_COLOR_SCHEMES[widgetTheme]}
      fonts={getThemeFonts(widgetTheme, hasCustomFont)}
      eyebrow={formatMessage(impactStatsMessages.defaultEyebrow)}
      title={formatMessage(impactStatsMessages.defaultTitle2)}
      titleHighlight={formatMessage(impactStatsMessages.defaultTitleHighlight2)}
      footnote={formatMessage(impactStatsMessages.defaultFootnote)}
      stats={stats}
    />
  );
};

export default ImpactStatsSample;
