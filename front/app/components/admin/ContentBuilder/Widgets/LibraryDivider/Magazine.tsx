import React from 'react';

import { Box, colors } from '@citizenlab/cl2-component-library';
import { useTheme } from 'styled-components';

import Dot from './Dot';

const Magazine = () => {
  const theme = useTheme();

  return (
    <Box
      data-cy="e2e-library-divider-magazine"
      display="flex"
      alignItems="center"
      gap="18px"
      aria-hidden
    >
      <Box flex="1" height="1px" bgColor={colors.divider} />
      <Dot size="7px" color={theme.colors.tenantSecondary} />
      <Box flex="1" height="1px" bgColor={colors.divider} />
    </Box>
  );
};

export default Magazine;
