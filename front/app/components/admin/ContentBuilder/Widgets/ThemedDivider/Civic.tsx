import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useTheme } from 'styled-components';

import { generateTones } from 'utils/colorTones';

const Civic = () => {
  const theme = useTheme();
  const tones = generateTones(theme.colors.tenantPrimary);
  if (!tones) return null;

  return (
    <Box data-cy="e2e-themed-divider-civic" display="flex" aria-hidden>
      <Box width="48px" height="3px" bgColor={theme.colors.tenantSecondary} />
      <Box flex="1" height="3px" bgColor={tones.deep} />
    </Box>
  );
};

export default Civic;
