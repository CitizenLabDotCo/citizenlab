import React, { ComponentType } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { ColorScheme, getSurface } from '../_themed/colorSchemes';
import { ThemeFonts } from '../_themed/fonts';
import { WidgetPalette } from '../_themed/palette';

import Calm from './Calm';
import Civic from './Civic';
import Friendly from './Friendly';
import { LayoutProps, ViewAmbition, ViewTexts } from './layout';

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
  width: number;
  ambitions: ViewAmbition[];
};

// Draws from its props only, never from the saved settings, so the Branding page can show
// the colours and theme being edited.
const CityAmbitionsView = ({
  widgetTheme,
  palette,
  colorScheme,
  fonts,
  width,
  eyebrow,
  title,
  titleHighlight,
  intro,
  footnote,
  ambitions,
}: Props) => {
  const Layout = LAYOUTS[widgetTheme];

  return (
    <Box data-cy={`e2e-themed-city-ambitions-${widgetTheme}`}>
      <Layout
        widgetTheme={widgetTheme}
        surface={getSurface(palette, widgetTheme, colorScheme)}
        fonts={fonts}
        width={width}
        eyebrow={eyebrow}
        title={title}
        titleHighlight={titleHighlight}
        intro={intro}
        footnote={footnote}
        ambitions={ambitions}
      />
    </Box>
  );
};

export default CityAmbitionsView;
