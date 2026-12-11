import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import Eyebrow from '../_themed/Eyebrow';
import Figure from '../_themed/Figure';
import fluid from '../_themed/fluid';
import LinkButton from '../_themed/LinkButton';
import Panel from '../_themed/Panel';
import Signature from '../_themed/Signature';
import { sizeOf } from '../_themed/size';
import { ThemedText } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { LayoutProps } from './layout';

// The portrait on the left, the quote and signature beside it, centred on the photo.
// Stacked when narrow. The sizes are the design's own.
const Friendly = ({
  widgetTheme,
  surface,
  fonts,
  width,
  image,
  eyebrow,
  quote,
  name,
  role,
  paragraph,
  link,
}: LayoutProps) => {
  const desktop = sizeOf(width) === 'desktop';
  const civic = widgetTheme === 'civic';

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      <Box
        style={
          desktop
            ? {
                display: 'grid',
                gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
                columnGap: '24px',
                alignItems: 'center',
              }
            : undefined
        }
      >
        {image && (
          <Box
            style={desktop ? { gridColumn: '1 / 6' } : undefined}
            maxWidth={desktop ? undefined : '360px'}
            mb={desktop ? '0' : '32px'}
          >
            <Figure
              surface={surface}
              fonts={fonts}
              imageUrl={image.url}
              alt={image.alt}
              caption={image.caption}
              aspectRatio="4 / 5"
              radius={civic ? '4px' : '16px'}
            />
          </Box>
        )}
        <Box
          display="flex"
          flexDirection="column"
          alignItems="flex-start"
          gap="28px"
          style={
            desktop ? { gridColumn: image ? '7 / -1' : '1 / -1' } : undefined
          }
        >
          {eyebrow && (
            <Eyebrow widgetTheme={widgetTheme} surface={surface} fonts={fonts}>
              {eyebrow}
            </Eyebrow>
          )}
          <ThemedText
            as="blockquote"
            textStyle={{
              font: fonts.display,
              size: fluid(30, 3.9, 60, width),
              lineHeight: '1.02',
              letterSpacing: civic ? '-0.02em' : '-0.04em',
              color: surface.text,
            }}
          >
            {quote}
          </ThemedText>
          {paragraph && (
            <ThemedText
              textStyle={{
                font: fonts.reading,
                size: '20px',
                lineHeight: '28px',
                color: grey(surface, 'body'),
              }}
              style={{ maxWidth: '40ch' }}
            >
              {paragraph}
            </ThemedText>
          )}
          <Signature
            widgetTheme={widgetTheme}
            surface={surface}
            fonts={fonts}
            name={name}
            role={role}
          />
          {link && (
            <LinkButton
              widgetTheme={widgetTheme}
              surface={surface}
              fonts={fonts}
              label={link.label}
              target={link.target}
            />
          )}
        </Box>
      </Box>
    </Panel>
  );
};

export default Friendly;
