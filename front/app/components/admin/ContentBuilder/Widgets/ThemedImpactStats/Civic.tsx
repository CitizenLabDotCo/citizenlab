import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import useElementWidth from 'hooks/useElementWidth';

import fluid from '../_themed/fluid';
import Footnote from '../_themed/Footnote';
import Header from '../_themed/Header';
import ItemGrid from '../_themed/ItemGrid';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { ThemedText } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import Figure from './Figure';
import { figureSize, LayoutProps, statColumns } from './layout';

// A band in the strict grid of a printed report: a label column, a serif heading with
// its ending in italics, and figures divided by a hairline on top instead of cards. The
// sizes are the design's own, so they do not come from stylingConsts.
// The design's 84px figures over the 258px columns of four figures on a 1,200px widget.
const FIGURES = { share: 32.6, min: 48, max: 168 };

const Civic = ({
  widgetTheme,
  surface,
  fonts,
  width,
  eyebrow,
  title,
  titleHighlight,
  footnote,
  stats,
}: LayoutProps) => {
  const size = sizeOf(width);
  const { text } = surface;
  const muted = grey(surface, 'small');
  // A lone figure sits beside its label, as in the design; on a phone it stacks like the
  // others, as beside its label it would get half the width.
  const single = stats.length === 1 && size !== 'phone';
  const { width: listWidth, ref: listRef } =
    useElementWidth<HTMLUListElement>();
  const columns = statColumns(stats.length, size);
  const gap = size === 'phone' ? 16 : size === 'tablet' ? 20 : 24;
  const figureFontSize = figureSize({
    listWidth,
    columns,
    gap,
    padding: 0,
    row: single,
    sizing: FIGURES,
    stats,
  });

  const minHeight = {
    desktop: fluid(240, 24, 360, width),
    tablet: fluid(260, 34, 360, width),
    phone: undefined,
  }[size];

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
      <Box mt={size === 'phone' ? '48px' : fluid(40, 5, 72, width)}>
        <ItemGrid
          ref={listRef}
          columns={columns}
          columnGap={`${gap}px`}
          rowGap="0"
        >
          {stats.map((stat) => (
            <Box
              as="li"
              key={stat.key}
              display="flex"
              flexDirection={single ? 'row-reverse' : 'column-reverse'}
              justifyContent="space-between"
              alignItems={single ? 'flex-end' : 'stretch'}
              gap={size === 'phone' ? '48px' : '24px'}
              minHeight={single ? undefined : minHeight}
              pt="20px"
              pb="40px"
              borderTop={`1px solid ${grey(surface, 'line')}`}
            >
              <Figure
                figure={stat.figure}
                textStyle={{
                  font: fonts.display,
                  size: figureFontSize,
                  lineHeight: '0.9',
                  letterSpacing: '-0.02em',
                  color: surface.figure,
                }}
              />
              <Box>
                {stat.label && (
                  <ThemedText
                    textStyle={{
                      font: fonts.text,
                      size: '16px',
                      lineHeight: '20px',
                      color: text,
                    }}
                  >
                    {stat.label}
                  </ThemedText>
                )}
                {stat.subline && (
                  <ThemedText
                    textStyle={{
                      font: fonts.reading,
                      size: '16px',
                      lineHeight: '20px',
                      color: muted,
                    }}
                    style={{ marginTop: '4px' }}
                  >
                    {stat.subline}
                  </ThemedText>
                )}
              </Box>
            </Box>
          ))}
        </ItemGrid>
      </Box>
      {footnote && (
        <Footnote widgetTheme={widgetTheme} surface={surface} fonts={fonts}>
          {footnote}
        </Footnote>
      )}
    </Panel>
  );
};

export default Civic;
