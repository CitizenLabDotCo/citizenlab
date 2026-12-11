import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import Eyebrow from '../_themed/Eyebrow';
import Figure from '../_themed/Figure';
import fluid from '../_themed/fluid';
import Panel from '../_themed/Panel';
import Signature from '../_themed/Signature';
import { sizeOf } from '../_themed/size';
import { ThemedText } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { LayoutProps } from './layout';

// Everything on the page grid: the eyebrow and a square photo in the first three columns,
// the serif opening beside them, then the body text and signature under it. Stacked when
// narrow, the photo kept small. The sizes are the design's own.
const Civic = ({
  widgetTheme,
  surface,
  fonts,
  width,
  image,
  eyebrow,
  letter,
  secondParagraph,
  name,
  role,
}: LayoutProps) => {
  const size = sizeOf(width);
  const desktop = size === 'desktop';

  const eyebrowPart = eyebrow && (
    <Eyebrow widgetTheme={widgetTheme} surface={surface} fonts={fonts}>
      {eyebrow}
    </Eyebrow>
  );
  const figure = image && (
    <Figure
      surface={surface}
      fonts={fonts}
      imageUrl={image.url}
      alt={image.alt}
      caption={image.caption}
      aspectRatio="1 / 1"
      radius="0"
    />
  );
  const opening = (
    <ThemedText
      textStyle={{
        font: fonts.display,
        size: fluid(26, 3.2, 48, width),
        lineHeight: '1.1',
        letterSpacing: '-0.02em',
        color: surface.text,
      }}
      style={{ maxWidth: '36rem' }}
    >
      {letter}
    </ThemedText>
  );
  const body = secondParagraph && (
    <ThemedText
      textStyle={{
        font: fonts.reading,
        size: '20px',
        lineHeight: '28px',
        color: grey(surface, 'body'),
      }}
      style={{ maxWidth: '36rem' }}
    >
      {secondParagraph}
    </ThemedText>
  );
  const signature = (
    <Signature
      widgetTheme={widgetTheme}
      surface={surface}
      fonts={fonts}
      name={name}
      role={role}
    />
  );

  if (desktop) {
    return (
      <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
        <Box
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
            gridTemplateRows: 'auto auto auto 1fr',
            columnGap: '24px',
          }}
        >
          {eyebrowPart && (
            <Box style={{ gridColumn: '1 / 4', gridRow: 1 }}>{eyebrowPart}</Box>
          )}
          {figure && (
            <Box style={{ gridColumn: '1 / 4', gridRow: '2 / 5' }} mt="48px">
              {figure}
            </Box>
          )}
          <Box style={{ gridColumn: '4 / -1', gridRow: '1 / 3' }}>
            {opening}
          </Box>
          {body && (
            <Box style={{ gridColumn: '4 / 10', gridRow: 3 }} mt="48px">
              {body}
            </Box>
          )}
          <Box style={{ gridColumn: '4 / 10', gridRow: 4 }} mt="32px">
            {signature}
          </Box>
        </Box>
      </Panel>
    );
  }

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      {eyebrowPart && <Box mb="24px">{eyebrowPart}</Box>}
      {figure && (
        <Box maxWidth={size === 'tablet' ? '320px' : '240px'}>{figure}</Box>
      )}
      <Box mt={figure ? '48px' : '0'}>{opening}</Box>
      {body && <Box mt="32px">{body}</Box>}
      <Box mt="32px">{signature}</Box>
    </Panel>
  );
};

export default Civic;
