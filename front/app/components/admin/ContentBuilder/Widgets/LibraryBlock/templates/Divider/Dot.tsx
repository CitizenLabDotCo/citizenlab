import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

const Dot = ({ size, color }: { size: string; color: string }) => (
  <Box
    width={size}
    height={size}
    flexShrink={0}
    borderRadius="50%"
    bgColor={color}
  />
);

export default Dot;
