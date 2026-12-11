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

// Rounded cards: who said it on top, the quote large, and the city's response at the
// bottom under a ticked label. A lone pair takes the whole width, the response beside the
// quote. The sizes are the design's own.
const Friendly = ({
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
          columnGap={size === 'desktop' ? '24px' : '20px'}
          rowGap="12px"
        >
          {pairs.map((pair) => (
            <Box
              as="li"
              key={pair.key}
              flexDirection="column"
              alignItems={wide ? 'flex-end' : undefined}
              style={{
                display: wide ? 'grid' : 'flex',
                columnGap: '24px',
                gridTemplateColumns: wide
                  ? 'minmax(0, 7fr) minmax(0, 5fr)'
                  : undefined,
              }}
              minHeight={
                wide
                  ? undefined
                  : size === 'phone'
                  ? '240px'
                  : fluid(260, 26, 380, width)
              }
              p={fluid(20, 2.2, 32, width)}
              borderRadius="16px"
              bgColor={surface.card}
            >
              <Box display="flex" flexDirection="column">
                {pair.quote && (
                  <ThemedText
                    as="blockquote"
                    textStyle={{
                      font: fonts.display,
                      size: wide
                        ? fluid(32, 4, 60, width)
                        : fluid(24, 2.4, 36, width),
                      lineHeight: wide ? '1' : '1.1',
                      letterSpacing: '-0.035em',
                      color: surface.text,
                    }}
                    style={{ marginBottom: wide ? '0' : '32px' }}
                  >
                    {pair.quote}
                  </ThemedText>
                )}
                {pair.who && (
                  <ThemedText
                    textStyle={{
                      font: fonts.text,
                      size: '15px',
                      lineHeight: '20px',
                      color: grey(surface, 'small'),
                    }}
                    style={{ order: -1, marginBottom: '24px' }}
                  >
                    {pair.who}
                  </ThemedText>
                )}
              </Box>
              <Box mt={wide ? '0' : 'auto'}>
                {responseLabel && (
                  <Box mb="10px">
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

export default Friendly;
