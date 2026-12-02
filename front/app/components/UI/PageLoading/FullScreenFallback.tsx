import React from 'react';

import { Box, Spinner, colors } from '@citizenlab/cl2-component-library';

// For pages that cover the whole window, such as the form builders and the
// importer. It covers the window while the page loads, so the page underneath
// doesn't show for a moment first.
const FullScreenFallback = () => (
  <Box
    position="fixed"
    top="0"
    left="0"
    w="100%"
    h="100vh"
    zIndex="10000"
    bgColor={colors.background}
    display="flex"
    alignItems="center"
    justifyContent="center"
  >
    <Spinner />
  </Box>
);

export default FullScreenFallback;
