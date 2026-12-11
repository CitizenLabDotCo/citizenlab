import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { useWidgetPalette } from '../_themed/palette';

interface Props {
  dotSize: string;
  gap: string;
  // The line is the text colour at this opacity, so it suits any page background.
  lineOpacity: number;
}

// The design's divider: a hairline, a dot in the accent colour, a hairline.
const Rule = ({ dotSize, gap, lineOpacity }: Props) => {
  const palette = useWidgetPalette();
  if (!palette) return null;

  const line = (
    <Box flex="1" height="1px" bgColor={palette.text} opacity={lineOpacity} />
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
