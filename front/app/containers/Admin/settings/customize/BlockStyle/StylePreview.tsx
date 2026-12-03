import React from 'react';

import { Box, getTheme } from '@citizenlab/cl2-component-library';
import { ThemeProvider, useTheme } from 'styled-components';

import { BrandStyle } from 'hooks/useBrandStyle';

import LIBRARY_DIVIDER_LAYOUTS from 'components/admin/ContentBuilder/Widgets/LibraryDivider/layouts';

import { BrandingColors } from '../Branding';

interface Props {
  brandStyle: BrandStyle;
  colors: BrandingColors;
}

// The colours as edited, not yet saved, replace the app theme's tenant colours.
const StylePreview = ({ brandStyle, colors }: Props) => {
  const theme = useTheme();
  const previewColors = getTheme({
    data: { attributes: { settings: { core: colors } } },
  }).colors;
  const Layout = LIBRARY_DIVIDER_LAYOUTS[brandStyle];

  return (
    <ThemeProvider theme={{ ...theme, colors: previewColors }}>
      <Box data-cy={`e2e-block-style-preview-${brandStyle}`} py="12px">
        <Layout />
      </Box>
    </ThemeProvider>
  );
};

export default StylePreview;
