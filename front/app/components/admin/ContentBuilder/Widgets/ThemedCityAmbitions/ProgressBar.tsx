import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

type Props = {
  progress: number;
  height: string;
  radius: string;
  track: string;
  fill: string;
  marginTop: string;
};

// The bar under a percentage. Hidden from screen readers: the percentage next to it is the
// text. The fill grows from the line's start, so from the right in a right-to-left language.
const ProgressBar = ({
  progress,
  height,
  radius,
  track,
  fill,
  marginTop,
}: Props) => (
  <Box
    aria-hidden
    height={height}
    borderRadius={radius}
    bgColor={track}
    overflow="hidden"
    style={{ marginBlockStart: marginTop }}
  >
    <Box
      height="100%"
      borderRadius={radius}
      bgColor={fill}
      style={{ inlineSize: `${progress}%` }}
    />
  </Box>
);

export default ProgressBar;
