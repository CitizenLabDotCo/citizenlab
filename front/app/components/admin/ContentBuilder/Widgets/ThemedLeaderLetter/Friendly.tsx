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

// The photo on the left third, the letter beside it: a large opening, then body text and the
// signature. Stacked when narrow. The sizes are the design's own.
const Friendly = ({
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
  const desktop = sizeOf(width) === 'desktop';

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      <Box
        style={
          desktop
            ? {
                display: 'grid',
                gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
                columnGap: '24px',
              }
            : undefined
        }
      >
        {image && (
          <Box
            style={desktop ? { gridColumn: '1 / 5' } : undefined}
            maxWidth={desktop ? undefined : '320px'}
            mb={desktop ? '0' : '40px'}
          >
            <Figure
              surface={surface}
              fonts={fonts}
              imageUrl={image.url}
              alt={image.alt}
              caption={image.caption}
              aspectRatio="4 / 5"
              radius="16px"
            />
          </Box>
        )}
        <Box
          display="flex"
          flexDirection="column"
          alignItems="flex-start"
          gap="32px"
          style={
            desktop ? { gridColumn: image ? '6 / -1' : '1 / -1' } : undefined
          }
        >
          {eyebrow && (
            <Eyebrow widgetTheme={widgetTheme} surface={surface} fonts={fonts}>
              {eyebrow}
            </Eyebrow>
          )}
          <ThemedText
            textStyle={{
              font: fonts.display,
              size: fluid(26, 3.2, 48, width),
              lineHeight: '1.08',
              letterSpacing: '-0.035em',
              color: surface.text,
            }}
          >
            {letter}
          </ThemedText>
          {secondParagraph && (
            <ThemedText
              textStyle={{
                font: fonts.reading,
                size: '20px',
                lineHeight: '28px',
                color: grey(surface, 'body'),
              }}
              style={{ maxWidth: '40ch' }}
            >
              {secondParagraph}
            </ThemedText>
          )}
          <Signature
            widgetTheme={widgetTheme}
            surface={surface}
            fonts={fonts}
            name={name}
            role={role}
          />
        </Box>
      </Box>
    </Panel>
  );
};

export default Friendly;
