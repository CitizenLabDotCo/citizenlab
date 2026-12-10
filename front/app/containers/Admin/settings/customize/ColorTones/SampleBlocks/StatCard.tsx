import React, { ReactNode } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

interface Props {
  background: string;
  radius: string;
  children: ReactNode;
}

const StatCard = ({ background, radius, children }: Props) => (
  <Box
    flex="1 1 0"
    minWidth="160px"
    minHeight="104px"
    p="16px"
    borderRadius={radius}
    background={background}
    display="flex"
    flexDirection="column"
    justifyContent="space-between"
    gap="12px"
  >
    {children}
  </Box>
);

export default StatCard;
