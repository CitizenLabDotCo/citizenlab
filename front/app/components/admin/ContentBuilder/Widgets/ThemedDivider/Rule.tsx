import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useTheme } from 'styled-components';

import { accentOnLight, generateTones } from 'utils/colorTones';

interface Props {
  dotSize: string;
  gap: string;
  // Text mixed into whatever is behind the divider, so the line suits any page background.
  lineShare: number;
}

// The design's divider: a hairline, a dot in the accent colour, a hairline.
const Rule = ({ dotSize, gap, lineShare }: Props) => {
  const theme = useTheme();
  const primary = generateTones(theme.colors.tenantPrimary);
  const secondary = generateTones(theme.colors.tenantSecondary);
  if (!primary || !secondary) return null;

  const line = (
    <Box
      flex="1"
      height="1px"
      background={`color-mix(in oklab, ${theme.colors.tenantText} ${lineShare}%, transparent)`}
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
        bgColor={accentOnLight(primary, secondary)}
      />
      {line}
    </Box>
  );
};

export default Rule;
