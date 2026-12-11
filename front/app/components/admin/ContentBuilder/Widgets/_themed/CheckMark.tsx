import React from 'react';

import { Box, Icon } from '@citizenlab/cl2-component-library';

import { ViewBase } from './view';

type Props = Pick<ViewBase, 'widgetTheme' | 'surface'>;

// The tick before a response's label: on a small tile in Friendly (rounded) and Civic
// (square), plain in Calm.
const CheckMark = ({ widgetTheme, surface }: Props) => {
  if (widgetTheme === 'calm') {
    return <Icon name="check" width="16px" height="16px" fill={surface.text} />;
  }

  return (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="center"
      width="22px"
      height="22px"
      flex="0 0 auto"
      borderRadius={widgetTheme === 'friendly' ? '6px' : '0'}
      bgColor={surface.mark}
    >
      <Icon name="check" width="12px" height="12px" fill={surface.markText} />
    </Box>
  );
};

export default CheckMark;
