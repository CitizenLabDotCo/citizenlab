import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import Rule from './Rule';

const Friendly = () => (
  <Box data-cy="e2e-themed-divider-friendly">
    <Rule dotSize="12px" gap="16px" lineOpacity={0.22} />
  </Box>
);

export default Friendly;
