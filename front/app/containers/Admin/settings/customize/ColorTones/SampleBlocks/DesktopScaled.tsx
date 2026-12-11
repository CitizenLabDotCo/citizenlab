import React, { ReactNode } from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useResizeDetector } from 'react-resize-detector';

import useElementWidth from 'hooks/useElementWidth';

// The width a sample is drawn at.
export const DESKTOP_WIDTH = 1100;

// Draws a sample at a desktop width and scales it down to the column, so it shows the widget
// as it looks across a page. Drawn at the column's own width it takes its phone layout, and
// its sizes, worked out from its width, all sit at their minimums.
const DesktopScaled = ({ children }: { children: ReactNode }) => {
  const { width, ref } = useElementWidth<HTMLDivElement>();
  const { height = 0, ref: innerRef } = useResizeDetector<HTMLDivElement>({
    handleWidth: false,
  });
  const scale = Math.min(1, width / DESKTOP_WIDTH);

  return (
    <Box ref={ref} height={`${height * scale}px`} overflow="hidden">
      <Box
        ref={innerRef}
        width={`${DESKTOP_WIDTH}px`}
        transform={`scale(${scale})`}
        style={{ transformOrigin: 'top left' }}
      >
        {children}
      </Box>
    </Box>
  );
};

export default DesktopScaled;
