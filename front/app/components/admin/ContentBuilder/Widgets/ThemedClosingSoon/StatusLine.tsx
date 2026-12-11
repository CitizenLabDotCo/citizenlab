import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { ThemedText } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { LayoutProps } from './layout';

type Props = Pick<
  LayoutProps,
  'widgetTheme' | 'surface' | 'fonts' | 'label' | 'timeLeft'
>;

// The label and the time left: in a pill in Friendly, after a dot in Calm, stacked in
// Civic. Left out when both are empty.
const StatusLine = ({
  widgetTheme,
  surface,
  fonts,
  label,
  timeLeft,
}: Props) => {
  if (!label && !timeLeft) return null;

  if (widgetTheme === 'friendly') {
    return (
      <Box
        display="inline-flex"
        flexWrap="wrap"
        gap="16px"
        px="14px"
        py="6px"
        borderRadius="999px"
        bgColor={surface.card}
      >
        {label && (
          <ThemedText
            as="span"
            textStyle={{
              font: fonts.text,
              size: '15px',
              lineHeight: '20px',
              color: surface.text,
            }}
          >
            {label}
          </ThemedText>
        )}
        {timeLeft && (
          <ThemedText
            as="span"
            textStyle={{
              font: fonts.text,
              size: '15px',
              lineHeight: '20px',
              color: surface.text,
            }}
          >
            {timeLeft}
          </ThemedText>
        )}
      </Box>
    );
  }

  if (widgetTheme === 'calm') {
    return (
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="4px 8px">
        <Box
          width="6px"
          height="6px"
          flex="0 0 auto"
          borderRadius="50%"
          bgColor={surface.accent}
        />
        {label && (
          <ThemedText
            as="span"
            textStyle={{
              font: fonts.text,
              size: '14px',
              lineHeight: '20px',
              color: surface.text,
            }}
          >
            {label}
          </ThemedText>
        )}
        {timeLeft && (
          <ThemedText
            as="span"
            textStyle={{
              font: fonts.text,
              size: '14px',
              lineHeight: '20px',
              color: grey(surface, 'body'),
            }}
          >
            {timeLeft}
          </ThemedText>
        )}
      </Box>
    );
  }

  return (
    <Box display="flex" flexDirection="column" gap="4px">
      {label && (
        <ThemedText
          as="span"
          textStyle={{
            font: fonts.text,
            size: '16px',
            lineHeight: '20px',
            color: surface.text,
          }}
        >
          {label}
        </ThemedText>
      )}
      {timeLeft && (
        <ThemedText
          as="span"
          textStyle={{
            font: fonts.text,
            size: '16px',
            lineHeight: '20px',
            color: grey(surface, 'body'),
          }}
        >
          {timeLeft}
        </ThemedText>
      )}
    </Box>
  );
};

export default StatusLine;
