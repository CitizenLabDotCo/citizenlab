import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import Rule from './Rule';

// The design draws no divider in Calm, where the gaps between its panels separate the
// widgets. Our pages have no panels, so Calm gets the small version its styles define.
const Calm = () => (
  <Box data-cy="e2e-themed-divider-calm">
    <Rule dotSize="6px" gap="12px" lineOpacity={0.2} />
  </Box>
);

export default Calm;
