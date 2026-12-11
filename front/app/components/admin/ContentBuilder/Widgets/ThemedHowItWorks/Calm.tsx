import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import fluid from '../_themed/fluid';
import Header from '../_themed/Header';
import ItemGrid from '../_themed/ItemGrid';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { itemsGap } from '../_themed/spacing';
import { ThemedText, ThemedTitle } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { LayoutProps } from './layout';

// No cards: columns divided by hairlines, stacked on a phone. The sizes are the design's own.
const Calm = ({
  widgetTheme,
  surface,
  fonts,
  width,
  eyebrow,
  title,
  titleHighlight,
  steps,
}: LayoutProps) => {
  const phone = sizeOf(width) === 'phone';
  const line = `1px solid ${grey(surface, 'line')}`;
  const hasHeader = !!(eyebrow || title || titleHighlight);

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      <Header
        widgetTheme={widgetTheme}
        surface={surface}
        fonts={fonts}
        width={width}
        eyebrow={eyebrow}
        title={title}
        titleHighlight={titleHighlight}
      />
      <Box mt={hasHeader ? itemsGap(widgetTheme, width) : '0'}>
        <ItemGrid
          as="ol"
          columns={phone ? 1 : steps.length}
          columnGap="0"
          rowGap="0"
        >
          {steps.map((step, index) => (
            <Box
              as="li"
              key={step.key}
              pt={phone ? '20px' : '0'}
              pb={phone ? '24px' : '8px'}
              pl={phone || index === 0 ? '0' : '24px'}
              pr={phone ? '0' : '24px'}
              borderTop={phone ? line : undefined}
              borderLeft={!phone && index > 0 ? line : undefined}
            >
              <ThemedText
                aria-hidden
                textStyle={{
                  font: fonts.text,
                  size: '14px',
                  lineHeight: '20px',
                  weight: 500,
                  color: grey(surface, 'small'),
                }}
                style={{
                  fontVariantNumeric: 'tabular-nums',
                  marginBottom: phone ? '24px' : fluid(40, 6, 72, width),
                }}
              >
                {String(index + 1).padStart(2, '0')}
              </ThemedText>
              {step.title && (
                <ThemedTitle
                  as="h3"
                  textStyle={{
                    font: fonts.display,
                    size: '24px',
                    lineHeight: '28px',
                    weight: 500,
                    letterSpacing: '-0.015em',
                    color: surface.text,
                  }}
                  style={{ marginBottom: '8px' }}
                >
                  {step.title}
                </ThemedTitle>
              )}
              {step.text && (
                <ThemedText
                  textStyle={{
                    font: fonts.reading,
                    size: '18px',
                    lineHeight: '28px',
                    color: grey(surface, 'body'),
                  }}
                  style={{ maxWidth: '36ch' }}
                >
                  {step.text}
                </ThemedText>
              )}
            </Box>
          ))}
        </ItemGrid>
      </Box>
    </Panel>
  );
};

export default Calm;
