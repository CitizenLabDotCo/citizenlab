import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { ThemedText } from './ThemedText';
import { grey, ViewBase } from './view';

type Props = Pick<ViewBase, 'widgetTheme' | 'surface' | 'fonts'> & {
  children: string;
};

// The short line above a heading: a pill in Friendly, a dot in Calm, a square in Civic.
const Eyebrow = ({ widgetTheme, surface, fonts, children }: Props) => {
  const { text, card, mark } = surface;

  if (widgetTheme === 'friendly') {
    return (
      <Box
        display="inline-flex"
        px="14px"
        py="6px"
        borderRadius="999px"
        bgColor={card}
      >
        <ThemedText
          textStyle={{
            font: fonts.text,
            size: '15px',
            lineHeight: '20px',
            color: text,
          }}
        >
          {children}
        </ThemedText>
      </Box>
    );
  }

  if (widgetTheme === 'calm') {
    return (
      <Box display="flex" alignItems="center" gap="8px">
        <Box
          width="6px"
          height="6px"
          flex="0 0 auto"
          borderRadius="50%"
          bgColor={mark}
        />
        <ThemedText
          textStyle={{
            font: fonts.text,
            size: '14px',
            lineHeight: '20px',
            weight: 500,
            color: grey(surface, 'eyebrow'),
          }}
        >
          {children}
        </ThemedText>
      </Box>
    );
  }

  return (
    <Box display="flex" alignItems="center">
      <Box width="8px" height="8px" mr="10px" flex="0 0 auto" bgColor={mark} />
      <ThemedText
        textStyle={{
          font: fonts.text,
          size: '16px',
          lineHeight: '20px',
          color: text,
        }}
      >
        {children}
      </ThemedText>
    </Box>
  );
};

export default Eyebrow;
