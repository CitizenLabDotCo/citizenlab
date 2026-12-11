import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import fluid from './fluid';
import Highlight from './Highlight';
import { ThemedTitle } from './ThemedText';
import { grey, ViewBase } from './view';

type Props = ViewBase & {
  title?: string;
  // The heading's last words, highlighted in the theme's style.
  titleHighlight?: string;
};

// A themed widget's heading: Friendly's marker, Calm's grey opening with the ending in full
// colour, Civic's italics. The sizes are the design's own.
const Heading = ({
  widgetTheme,
  surface,
  fonts,
  width,
  title,
  titleHighlight,
}: Props) => {
  if (!title && !titleHighlight) return null;

  const { text } = surface;
  const space = title && titleHighlight && ' ';

  if (widgetTheme === 'friendly') {
    return (
      <ThemedTitle
        textStyle={{
          font: fonts.display,
          size: fluid(36, 5.6, 88, width),
          lineHeight: '0.98',
          letterSpacing: '-0.045em',
          color: text,
        }}
        style={{ maxWidth: '16ch' }}
      >
        {title}
        {space}
        {titleHighlight && (
          <Highlight
            fill={surface.highlightFill}
            textColor={surface.highlightText}
          >
            {titleHighlight}
          </Highlight>
        )}
      </ThemedTitle>
    );
  }

  if (widgetTheme === 'calm') {
    return (
      <ThemedTitle
        textStyle={{
          font: fonts.display,
          size: fluid(30, 3.7, 52, width),
          lineHeight: '1.08',
          weight: 500,
          letterSpacing: '-0.025em',
          color: titleHighlight ? grey(surface, 'heading') : text,
        }}
        style={{ maxWidth: '20ch' }}
      >
        {title}
        {space}
        {titleHighlight && (
          <Box as="span" color={text}>
            {titleHighlight}
          </Box>
        )}
      </ThemedTitle>
    );
  }

  return (
    <ThemedTitle
      textStyle={{
        font: fonts.display,
        size: fluid(36, 5.2, 80, width),
        weight: 500,
        lineHeight: '1',
        letterSpacing: '-0.02em',
        color: text,
      }}
      style={{ maxWidth: '20ch' }}
    >
      {title}
      {space}
      {titleHighlight && <i>{titleHighlight}</i>}
    </ThemedTitle>
  );
};

export default Heading;
