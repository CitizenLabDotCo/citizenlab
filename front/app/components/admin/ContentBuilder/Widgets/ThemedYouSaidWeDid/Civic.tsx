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

import { LayoutProps, pairColumns } from './layout';

// Columns divided by a hairline on top instead of cards: who said it, a serif quote, and
// the response at the bottom under a ticked label. A lone pair takes the whole width, the
// response beside the quote. The sizes are the design's own.
const Civic = ({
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
  const wide = pairs.length === 1 && size === 'desktop';
  const gap = { desktop: '24px', tablet: '20px', phone: '16px' }[size];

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
        <ItemGrid
          columns={pairColumns(pairs.length, size)}
          columnGap={gap}
          rowGap="0"
        >
          {pairs.map((pair) => (
            <Box
              as="li"
              key={pair.key}
              flexDirection="column"
              alignItems={wide ? 'flex-end' : undefined}
              minHeight={
                wide || size === 'phone'
                  ? undefined
                  : fluid(240, 22, 320, width)
              }
              pt="20px"
              pb="40px"
              borderTop={`1px solid ${grey(surface, 'line')}`}
              style={{
                display: wide ? 'grid' : 'flex',
                columnGap: '24px',
                gridTemplateColumns: wide
                  ? 'minmax(0, 7fr) minmax(0, 5fr)'
                  : undefined,
              }}
            >
              <Box display="flex" flexDirection="column">
                {pair.quote && (
                  <ThemedText
                    as="blockquote"
                    textStyle={{
                      font: fonts.display,
                      size: fluid(24, 2.6, 38, width),
                      lineHeight: '1.06',
                      letterSpacing: '-0.02em',
                      color: surface.text,
                    }}
                    style={{ marginBottom: wide ? '0' : '40px' }}
                  >
                    {pair.quote}
                  </ThemedText>
                )}
                {pair.who && (
                  <ThemedText
                    textStyle={{
                      font: fonts.text,
                      size: '16px',
                      lineHeight: '20px',
                      color: surface.text,
                    }}
                    style={{ order: -1, marginBottom: '32px' }}
                  >
                    {pair.who}
                  </ThemedText>
                )}
              </Box>
              <Box mt={wide ? '0' : 'auto'}>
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
                      size: '18px',
                      lineHeight: '26px',
                      color: grey(surface, 'body'),
                    }}
                    style={{ maxWidth: '34ch' }}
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

export default Civic;
