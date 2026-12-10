import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { mix, useWidgetPalette } from '../_themed/palette';

interface Props {
  dotSize: string;
  gap: string;
  // Text mixed into whatever is behind the divider, so the line suits any page background.
  lineShare: number;
}

// The design's divider: a hairline, a dot in the accent colour, a hairline.
const Rule = ({ dotSize, gap, lineShare }: Props) => {
  const palette = useWidgetPalette();
  if (!palette) return null;

  const line = (
    <Box
      flex="1"
      height="1px"
      background={mix(palette.text, lineShare, 'transparent')}
    />
  );

  return (
    <Box display="flex" alignItems="center" gap={gap} aria-hidden>
      {line}
      <Box
        width={dotSize}
        height={dotSize}
        flex="0 0 auto"
        borderRadius="50%"
        bgColor={palette.accentOnLight}
      />
      {line}
    </Box>
  );
};

export default Rule;
