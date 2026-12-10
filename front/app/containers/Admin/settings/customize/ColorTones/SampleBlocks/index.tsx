import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { Palette } from '../types';

import DarkBlock from './DarkBlock';
import LightBlock from './LightBlock';
import { getSampleTheme } from './sampleTheme';

interface Props {
  palette: Palette;
  widgetTheme: WidgetTheme;
  hasCustomFont: boolean;
}

// A picture of two blocks, described by the caption under it, so screen readers skip it.
const SampleBlocks = ({ palette, widgetTheme, hasCustomFont }: Props) => {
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
      <LightBlock palette={palette} sampleTheme={sampleTheme} />
      <DarkBlock palette={palette} sampleTheme={sampleTheme} />
    </Box>
  );
};

export default SampleBlocks;
