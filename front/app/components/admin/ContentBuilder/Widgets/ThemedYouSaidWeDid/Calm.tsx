import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import CheckLabel from '../_themed/CheckLabel';
import fluid from '../_themed/fluid';
import Header from '../_themed/Header';
import ItemGrid from '../_themed/ItemGrid';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { itemsGap } from '../_themed/spacing';
import { ThemedText } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { LayoutProps } from './layout';

// One card per pair, stacked whatever their number: what was said on the left, what the city
// did on the right, a hairline between them. On a phone the response goes under a hairline
// instead. The sizes are the design's own.
const Calm = ({
  widgetTheme,
  surface,
  fonts,
  width,
  title,
  titleHighlight,
  responseLabel,
  pairs,
}: LayoutProps) => {
  const size = sizeOf(width);
  const split = size !== 'phone';
  const line = grey(surface, 'line');

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      <Header
        widgetTheme={widgetTheme}
        surface={surface}
        fonts={fonts}
        width={width}
        title={title}
        titleHighlight={titleHighlight}
      />
      <Box mt={title || titleHighlight ? itemsGap(widgetTheme, width) : '0'}>
        <ItemGrid columns={1} columnGap="12px" rowGap="12px">
          {pairs.map((pair) => (
            <Box
              as="li"
              key={pair.key}
              p={size === 'phone' ? '20px' : '24px'}
              borderRadius="12px"
              bgColor={surface.card}
              style={{
                display: 'grid',
                gridTemplateColumns: split
                  ? 'minmax(0, 1fr) minmax(0, 1fr)'
                  : 'minmax(0, 1fr)',
                columnGap: '64px',
                // The hairline down the middle, short of the card's edges.
                backgroundImage: split
                  ? `linear-gradient(${line}, ${line})`
                  : undefined,
                backgroundSize: '1px calc(100% - 48px)',
                backgroundPosition: '50% 50%',
                backgroundRepeat: 'no-repeat',
              }}
            >
              <Box>
                {pair.quote && (
                  <ThemedText
                    as="blockquote"
                    textStyle={{
                      font: fonts.reading,
                      size: fluid(22, 2.3, 28, width),
                      lineHeight: '1.3',
                      color: surface.text,
                    }}
                    style={{
                      maxWidth: size === 'desktop' ? '24ch' : '26ch',
                      marginBottom: split ? '16px' : '12px',
                    }}
                  >
                    {pair.quote}
                  </ThemedText>
                )}
                {pair.who && (
                  <ThemedText
                    textStyle={{
                      font: fonts.text,
                      size: '14px',
                      lineHeight: '20px',
                      color: grey(surface, 'small'),
                    }}
                  >
                    {pair.who}
                  </ThemedText>
                )}
              </Box>
              <Box
                mt={split ? '4px' : '24px'}
                pt={split ? '0' : '24px'}
                borderTop={split ? undefined : `1px solid ${line}`}
              >
                {responseLabel && (
                  <Box mb="8px">
                    <CheckLabel
                      widgetTheme={widgetTheme}
                      surface={surface}
                      fonts={fonts}
                    >
                      {responseLabel}
                    </CheckLabel>
                  </Box>
                )}
                {pair.response && (
                  <ThemedText
                    textStyle={{
                      font: fonts.reading,
                      size: '20px',
                      lineHeight: '28px',
                      color: surface.text,
                    }}
                    style={{ maxWidth: '40ch' }}
                  >
                    {pair.response}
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

export default Calm;
