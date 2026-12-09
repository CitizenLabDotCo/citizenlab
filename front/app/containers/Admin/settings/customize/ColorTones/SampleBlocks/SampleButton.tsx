import React, { ReactNode } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { ButtonText } from './parts';

interface Props {
  background: string;
  color: string;
  radius: string;
  children: ReactNode;
}

// A picture of a button: the sample is not interactive.
const SampleButton = ({ background, color, radius, children }: Props) => (
  <Box
    as="span"
    display="inline-flex"
    alignItems="center"
    height="36px"
    mt="20px"
    px="16px"
    borderRadius={radius}
    bgColor={background}
    color={color}
  >
    <ButtonText>{children}</ButtonText>
  </Box>
);

export default SampleButton;
