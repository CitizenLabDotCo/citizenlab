import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

// Not shared with ProjectPageBuilder's SkeletonDot: that one is a fixed grey loading
// placeholder, this one a brand-coloured decoration, so they change for different reasons.
const Dot = ({ size, color }: { size: string; color: string }) => (
  <Box
    width={size}
    height={size}
    flex="0 0 auto"
    borderRadius="50%"
    bgColor={color}
  />
);

export default Dot;
