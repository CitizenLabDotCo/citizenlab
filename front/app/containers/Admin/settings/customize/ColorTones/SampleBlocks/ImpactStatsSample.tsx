import React from 'react';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { DEFAULT_COLOR_SCHEMES } from 'components/admin/ContentBuilder/Widgets/_themed/colorSchemes';
import { getThemeFonts } from 'components/admin/ContentBuilder/Widgets/_themed/fonts';
import { WidgetPalette } from 'components/admin/ContentBuilder/Widgets/_themed/palette';
import { FIGURE_LABELS } from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/figures';
import ImpactStatsView from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/ImpactStatsView';
import impactStatsMessages from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/messages';

import { useIntl } from 'utils/cl-intl';

import DesktopScaled from './DesktopScaled';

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
      key: 'ideas',
      figure: formatNumber(1286),
      label: formatMessage(FIGURE_LABELS.ideas),
    },
    {
      key: 'projects_open',
      figure: formatNumber(10),
      label: formatMessage(FIGURE_LABELS.projects_open),
    },
    {
      key: 'inputs_accepted',
      figure: formatNumber(214),
      label: formatMessage(FIGURE_LABELS.inputs_accepted),
    },
  ];

  return (
    <DesktopScaled>
      <ImpactStatsView
        widgetTheme={widgetTheme}
        palette={palette}
        colorScheme={DEFAULT_COLOR_SCHEMES[widgetTheme]}
        fonts={getThemeFonts(widgetTheme, hasCustomFont)}
        eyebrow={formatMessage(impactStatsMessages.defaultEyebrow)}
        title={formatMessage(impactStatsMessages.defaultTitle2)}
        titleHighlight={formatMessage(
          impactStatsMessages.defaultTitleHighlight2
        )}
        footnote={formatMessage(impactStatsMessages.defaultFootnote)}
        stats={stats}
      />
    </DesktopScaled>
  );
};

export default ImpactStatsSample;
