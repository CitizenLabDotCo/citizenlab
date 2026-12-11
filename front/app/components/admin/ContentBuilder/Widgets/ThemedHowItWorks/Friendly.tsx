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

// The design numbers the steps in Roman numerals.
const NUMBERS = ['I.', 'II.', 'III.'];

// Rounded cards, the number large at the top and the step's title and text at the bottom.
// The sizes are the design's own.
const Friendly = ({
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
          columnGap={size === 'desktop' ? '24px' : '20px'}
          rowGap="12px"
        >
          {steps.map((step, index) => (
            <Box
              as="li"
              key={step.key}
              display="flex"
              flexDirection="column"
              minHeight={
                size === 'phone' ? '240px' : fluid(260, 26, 380, width)
              }
              p={fluid(20, 2.2, 32, width)}
              borderRadius="16px"
              bgColor={surface.card}
            >
              <ThemedText
                aria-hidden
                textStyle={{
                  font: fonts.display,
                  size: fluid(40, 4.4, 64, width),
                  lineHeight: '1',
                  letterSpacing: '-0.04em',
                  color: surface.number,
                }}
              >
                {NUMBERS[index]}
              </ThemedText>
              <Box mt="auto" pt="24px">
                {step.title && (
                  <ThemedTitle
                    as="h3"
                    textStyle={{
                      font: fonts.display,
                      size: fluid(24, 2.4, 34, width),
                      lineHeight: '1.05',
                      letterSpacing: '-0.035em',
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
                      color: grey(surface, 'body'),
                    }}
                    style={{ maxWidth: '38ch', minHeight: '72px' }}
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

export default Friendly;
