import React, { ComponentType } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import useElementWidth from 'hooks/useElementWidth';
import { WidgetTheme } from 'hooks/useWidgetTheme';

import { ColorScheme, getSurface } from '../_themed/colorSchemes';
import { ThemeFonts } from '../_themed/fonts';
import { WidgetPalette } from '../_themed/palette';

import Calm from './Calm';
import Civic from './Civic';
import Friendly from './Friendly';
import { LayoutProps, Size, sizeOf, ViewStat, ViewTexts } from './layout';

const LAYOUTS: Record<WidgetTheme, ComponentType<LayoutProps>> = {
  friendly: Friendly,
  calm: Calm,
  civic: Civic,
};

type Props = ViewTexts & {
  widgetTheme: WidgetTheme;
  palette: WidgetPalette;
  colorScheme: ColorScheme;
  fonts: ThemeFonts;
  stats: ViewStat[];
  // Unset: the layout for the widget's width. The Branding page asks for the desktop one,
  // as its sample sits in a narrow column but stands for a widget across a page.
  size?: Size;
};

// Draws from its props only, never from the saved settings, so the Branding page can show
// the colours and theme being edited.
const ImpactStatsView = ({
  widgetTheme,
  palette,
  colorScheme,
  fonts,
  eyebrow,
  title,
  titleHighlight,
  footnote,
  stats,
  size,
}: Props) => {
  const { width, ref } = useElementWidth<HTMLDivElement>();
  const Layout = LAYOUTS[widgetTheme];

  return (
    <Box ref={ref} data-cy={`e2e-themed-impact-stats-${widgetTheme}`}>
      <Layout
        surface={getSurface(palette, widgetTheme, colorScheme)}
        fonts={fonts}
        width={width}
        size={size ?? sizeOf(width)}
        eyebrow={eyebrow}
        title={title}
        titleHighlight={titleHighlight}
        footnote={footnote}
        stats={stats}
      />
    </Box>
  );
};

export default ImpactStatsView;
