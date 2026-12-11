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

import { LayoutProps, stepColumns } from './layout';

// Columns under a hairline: a small number, and the serif title and text at the bottom. The
// sizes are the design's own.
const Civic = ({
  widgetTheme,
  surface,
  fonts,
  width,
  eyebrow,
  title,
  titleHighlight,
  steps,
}: LayoutProps) => {
  const size = sizeOf(width);
  const phone = size === 'phone';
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
          columns={stepColumns(steps.length, size)}
          columnGap={{ desktop: '24px', tablet: '20px', phone: '16px' }[size]}
          rowGap="0"
        >
          {steps.map((step, index) => (
            <Box
              as="li"
              key={step.key}
              display="flex"
              flexDirection="column"
              minHeight={phone ? undefined : fluid(120, 11, 180, width)}
              pt="20px"
              pb="40px"
              borderTop={`1px solid ${grey(surface, 'line')}`}
            >
              <ThemedText
                aria-hidden
                textStyle={{
                  font: fonts.display,
                  size: '16px',
                  lineHeight: '20px',
                  color: surface.text,
                }}
              >
                {index + 1}
              </ThemedText>
              <Box mt={phone ? '48px' : 'auto'} pt={phone ? '0' : '24px'}>
                {step.title && (
                  <ThemedTitle
                    as="h3"
                    textStyle={{
                      font: fonts.display,
                      size: fluid(24, 2.6, 36, width),
                      lineHeight: '1.05',
                      letterSpacing: '-0.02em',
                      color: surface.text,
                    }}
                    style={{ marginBottom: '12px' }}
                  >
                    {step.title}
                  </ThemedTitle>
                )}
                {step.text && (
                  <ThemedText
                    textStyle={{
                      font: fonts.reading,
                      size: '16px',
                      lineHeight: '24px',
                      letterSpacing: '-0.01em',
                      color: grey(surface, 'body'),
                    }}
                    style={{ maxWidth: '36ch', minHeight: '72px' }}
                  >
                    {step.text}
                  </ThemedText>
                )}
              </Box>
            </Box>
          ))}
        </ItemGrid>
      </Box>
    </Panel>
  );
};

export default Civic;
