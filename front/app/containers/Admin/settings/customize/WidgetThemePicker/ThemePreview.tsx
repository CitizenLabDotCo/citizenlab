import React from 'react';

import { Box, getTheme } from '@citizenlab/cl2-component-library';
import { ThemeProvider, useTheme } from 'styled-components';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import THEMED_DIVIDER_LAYOUTS from 'components/admin/ContentBuilder/Widgets/ThemedDivider/layouts';

import { BrandingColors } from '../types';

interface Props {
  widgetTheme: WidgetTheme;
  colors: BrandingColors;
}

// The colours as edited, not yet saved, replace the app theme's tenant colours.
const ThemePreview = ({ widgetTheme, colors }: Props) => {
  const theme = useTheme();
  const previewColors = getTheme({
    data: { attributes: { settings: { core: colors } } },
  }).colors;
  const Layout = THEMED_DIVIDER_LAYOUTS[widgetTheme];

  return (
    <ThemeProvider theme={{ ...theme, colors: previewColors }}>
      <Box data-cy={`e2e-widget-theme-preview-${widgetTheme}`} py="12px">
        <Layout />
      </Box>
    </ThemeProvider>
  );
};

export default ThemePreview;
