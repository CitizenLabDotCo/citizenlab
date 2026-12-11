import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { ThemedText } from './ThemedText';
import { grey, ViewBase } from './view';

type Props = Pick<ViewBase, 'surface' | 'fonts'> & {
  imageUrl: string;
  alt: string;
  caption?: string;
  aspectRatio: string;
  radius: string;
};

// A photo cropped to the theme's proportions, with an optional caption under it.
const Figure = ({
  surface,
  fonts,
  imageUrl,
  alt,
  caption,
  aspectRatio,
  radius,
}: Props) => (
  <Box as="figure" m="0">
    <img
      src={imageUrl}
      alt={alt}
      style={{
        display: 'block',
        width: '100%',
        aspectRatio,
        objectFit: 'cover',
        borderRadius: radius,
      }}
    />
    {caption && (
      <ThemedText
        as="figcaption"
        textStyle={{
          font: fonts.text,
          size: '14px',
          lineHeight: '20px',
          color: grey(surface, 'small'),
        }}
        style={{ marginTop: '12px' }}
      >
        {caption}
      </ThemedText>
    )}
  </Box>
);

export default Figure;
