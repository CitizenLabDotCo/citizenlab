import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useTheme } from 'styled-components';

import Dot from './Dot';

const Friendly = ({ withPadding }: { withPadding: boolean }) => {
  const theme = useTheme();
  const tint = theme.colors.tenantPrimaryLighten75;

  return (
    <Box
      data-cy="e2e-library-divider-friendly"
      display="flex"
      alignItems="center"
      justifyContent="center"
      gap="20px"
      py={withPadding ? '34px' : undefined}
      aria-hidden
    >
      <Box
        flex="1"
        maxWidth="300px"
        height="1px"
        background={`linear-gradient(to right, transparent, ${tint})`}
      />
      <Dot size="10px" color={tint} />
      <Dot size="14px" color={theme.colors.tenantSecondary} />
      <Dot size="10px" color={theme.colors.tenantPrimary} />
      <Box
        flex="1"
        maxWidth="300px"
        height="1px"
        background={`linear-gradient(to left, transparent, ${tint})`}
      />
    </Box>
  );
};

export default Friendly;
