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

// The photo beside the letter, set in the reading face; on a phone the photo goes on top,
// cropped wider. The sizes are the design's own.
const Calm = ({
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
  const phone = size === 'phone';
  // A tablet puts the photo in three of eight columns; wide, four of twelve with one free.
  const columns = size === 'tablet' ? 8 : 12;
  const figureColumn = size === 'tablet' ? '1 / 4' : '1 / 5';
  const textColumn = !image
    ? '1 / -1'
    : size === 'tablet'
    ? '4 / -1'
    : '6 / -1';

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      <Box
        style={
          phone
            ? undefined
            : {
                display: 'grid',
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                columnGap: '12px',
              }
        }
      >
        {image && (
          <Box
            style={phone ? undefined : { gridColumn: figureColumn }}
            mb={phone ? '24px' : '0'}
          >
            <Figure
              surface={surface}
              fonts={fonts}
              imageUrl={image.url}
              alt={image.alt}
              caption={image.caption}
              aspectRatio={phone ? '4 / 3' : '4 / 5'}
              radius="12px"
            />
          </Box>
        )}
        <Box
          style={phone ? undefined : { gridColumn: textColumn }}
          pl={size === 'tablet' && image ? '20px' : '0'}
        >
          {eyebrow && (
            <Box mb="20px">
              <Eyebrow
                widgetTheme={widgetTheme}
                surface={surface}
                fonts={fonts}
              >
                {eyebrow}
              </Eyebrow>
            </Box>
          )}
          <ThemedText
            textStyle={{
              font: fonts.reading,
              size: fluid(24, 2.7, 36, width),
              lineHeight: '1.25',
              letterSpacing: '-0.01em',
              color: surface.text,
            }}
            style={{ maxWidth: '28ch', marginBottom: '24px' }}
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
              style={{ maxWidth: '52ch', marginBottom: '16px' }}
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
            marginTop="32px"
          />
        </Box>
      </Box>
    </Panel>
  );
};

export default Calm;
