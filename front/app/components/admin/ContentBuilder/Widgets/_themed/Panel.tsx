import React, { ReactNode } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import fluid from './fluid';
import { sizeOf } from './size';
import { ViewBase } from './view';

type Props = Pick<ViewBase, 'widgetTheme' | 'surface' | 'width'> & {
  children: ReactNode;
};

// The block every themed widget is drawn in: Friendly's rounded panel, Calm's softer one,
// Civic's full-width band. The sizes are the design's own, so they do not come from
// stylingConsts.
const Panel = ({ widgetTheme, surface, width, children }: Props) => {
  const size = sizeOf(width);

  if (widgetTheme === 'friendly') {
    return (
      <Box
        bgColor={surface.panel}
        borderRadius={fluid(16, 2, 28, width)}
        px={fluid(24, 4, 64, width)}
        py={fluid(40, 5, 80, width)}
      >
        {children}
      </Box>
    );
  }

  if (widgetTheme === 'calm') {
    return (
      <Box
        bgColor={surface.panel}
        borderRadius="20px"
        px={
          {
            desktop: fluid(40, 4.6, 64, width),
            tablet: '32px',
            phone: '20px',
          }[size]
        }
        py={
          {
            desktop: fluid(56, 5.6, 80, width),
            tablet: fluid(48, 7, 64, width),
            phone: '40px',
          }[size]
        }
      >
        {children}
      </Box>
    );
  }

  return (
    <Box
      bgColor={surface.panel}
      px={size === 'phone' ? '16px' : fluid(24, 4, 64, width)}
      py={
        size === 'phone' ? fluid(64, 16, 96, width) : fluid(64, 8, 120, width)
      }
    >
      {children}
    </Box>
  );
};

export default Panel;
