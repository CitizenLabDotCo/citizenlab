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

// The portrait beside a quote in the reading face, centred on the photo; stacked on a
// phone. The sizes are the design's own.
const Calm = ({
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
  const size = sizeOf(width);
  const phone = size === 'phone';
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
                alignItems: 'center',
              }
        }
      >
        {image && (
          <Box
            style={phone ? undefined : { gridColumn: figureColumn }}
            maxWidth={phone ? '320px' : undefined}
            mb={phone ? '24px' : '0'}
          >
            <Figure
              surface={surface}
              fonts={fonts}
              imageUrl={image.url}
              alt={image.alt}
              caption={image.caption}
              aspectRatio="4 / 5"
              radius="12px"
            />
          </Box>
        )}
        <Box
          display="flex"
          flexDirection="column"
          alignItems="flex-start"
          gap="20px"
          style={phone ? undefined : { gridColumn: textColumn }}
          pl={size === 'tablet' && image ? '20px' : '0'}
        >
          {eyebrow && (
            <Eyebrow widgetTheme={widgetTheme} surface={surface} fonts={fonts}>
              {eyebrow}
            </Eyebrow>
          )}
          <ThemedText
            as="blockquote"
            textStyle={{
              font: fonts.reading,
              size: fluid(30, 3.6, 48, width),
              lineHeight: '1.15',
              letterSpacing: '-0.015em',
              color: surface.text,
            }}
            style={{ maxWidth: '22ch', textWrap: 'balance' }}
          >
            {quote}
          </ThemedText>
          {paragraph && (
            <ThemedText
              textStyle={{
                font: fonts.reading,
                size: '18px',
                lineHeight: '28px',
                color: grey(surface, 'body'),
              }}
              style={{ maxWidth: '48ch' }}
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

export default Calm;
