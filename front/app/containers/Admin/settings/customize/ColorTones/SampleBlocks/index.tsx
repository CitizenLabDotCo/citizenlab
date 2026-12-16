import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { WidgetPalette } from 'components/admin/ContentBuilder/Widgets/_themed/palette';

import { Palette } from '../types';

import DarkBlock from './DarkBlock';
import ImpactStatsSample from './ImpactStatsSample';
import { getSampleTheme } from './sampleTheme';

interface Props {
  palette: Palette;
  widgetPalette: WidgetPalette;
  widgetTheme: WidgetTheme;
  hasCustomFont: boolean;
}

// Two sample widgets, described by the caption under it, so screen readers skip it.
const SampleBlocks = ({
  palette,
  widgetPalette,
  widgetTheme,
  hasCustomFont,
}: Props) => {
  const sampleTheme = getSampleTheme(widgetTheme, hasCustomFont);

  return (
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
      <DarkBlock palette={palette} sampleTheme={sampleTheme} />
    </Box>
  );
};

export default SampleBlocks;
