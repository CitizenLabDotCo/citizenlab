import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useResizeDetector } from 'react-resize-detector';

import useElementWidth from 'hooks/useElementWidth';
import { WidgetTheme } from 'hooks/useWidgetTheme';

import { DEFAULT_COLOR_SCHEMES } from 'components/admin/ContentBuilder/Widgets/_themed/colorSchemes';
import { getThemeFonts } from 'components/admin/ContentBuilder/Widgets/_themed/fonts';
import { WidgetPalette } from 'components/admin/ContentBuilder/Widgets/_themed/palette';
import { FIGURE_LABELS } from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/figures';
import ImpactStatsView from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/ImpactStatsView';
import impactStatsMessages from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/messages';

import { useIntl } from 'utils/cl-intl';

// Drawn at a desktop width and scaled down to the column, so the sample shows the widget
// as it looks across a page. Drawn at the column's own width it takes its phone layout,
// and its sizes, worked out from its width, all sit at their minimums.
const DESKTOP_WIDTH = 1100;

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

  const { width, ref } = useElementWidth<HTMLDivElement>();
  const { height = 0, ref: innerRef } = useResizeDetector<HTMLDivElement>({
    handleWidth: false,
  });
  const scale = Math.min(1, width / DESKTOP_WIDTH);

  return (
    <Box ref={ref} height={`${height * scale}px`} overflow="hidden">
      <Box
        ref={innerRef}
        width={`${DESKTOP_WIDTH}px`}
        transform={`scale(${scale})`}
        style={{ transformOrigin: 'top left' }}
      >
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
      </Box>
    </Box>
  );
};

export default ImpactStatsSample;
