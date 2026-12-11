import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { WidgetPalette } from 'components/admin/ContentBuilder/Widgets/_themed/palette';

import CityAmbitionsSample from './CityAmbitionsSample';
import ImpactStatsSample from './ImpactStatsSample';

interface Props {
  widgetPalette: WidgetPalette;
  widgetTheme: WidgetTheme;
  hasCustomFont: boolean;
}

// Two sample widgets, described by the caption under it, so screen readers skip it.
const SampleBlocks = ({ widgetPalette, widgetTheme, hasCustomFont }: Props) => (
  <Box
    display="flex"
    flexDirection="column"
    gap="8px"
    maxWidth="720px"
    mt="24px"
    aria-hidden
  >
    <ImpactStatsSample
      palette={widgetPalette}
      widgetTheme={widgetTheme}
      hasCustomFont={hasCustomFont}
    />
    <CityAmbitionsSample
      palette={widgetPalette}
      widgetTheme={widgetTheme}
      hasCustomFont={hasCustomFont}
    />
  </Box>
);

export default SampleBlocks;
