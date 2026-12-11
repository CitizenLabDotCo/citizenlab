import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import CheckMark from './CheckMark';
import { ThemedText } from './ThemedText';
import { ViewBase } from './view';

type Props = Pick<ViewBase, 'widgetTheme' | 'surface' | 'fonts'> & {
  children: string;
};

// A label with a tick, above what the city did.
const CheckLabel = ({ widgetTheme, surface, fonts, children }: Props) => (
  <Box display="flex" alignItems="center" gap="8px">
    <CheckMark widgetTheme={widgetTheme} surface={surface} />
    <ThemedText
      textStyle={{
        font: fonts.text,
        size: { friendly: '15px', calm: '14px', civic: '16px' }[widgetTheme],
        lineHeight: '20px',
        weight: widgetTheme === 'civic' ? 400 : 500,
        color: surface.text,
      }}
    >
      {children}
    </ThemedText>
  </Box>
);

export default CheckLabel;
