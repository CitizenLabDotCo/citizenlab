import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useTheme } from 'styled-components';

import { generateTones } from 'utils/colorTones';

const Calm = () => {
  const theme = useTheme();
  const tones = generateTones(theme.colors.tenantPrimary);
  if (!tones) return null;

  return (
    <Box
      data-cy="e2e-themed-divider-calm"
      height="1px"
      bgColor={tones.soft}
      aria-hidden
    />
  );
};

export default Calm;
