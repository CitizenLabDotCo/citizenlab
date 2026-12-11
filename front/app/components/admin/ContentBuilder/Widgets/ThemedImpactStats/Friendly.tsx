import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import useElementWidth from 'hooks/useElementWidth';

import fluid, { fluidValue } from '../_themed/fluid';
import Footnote from '../_themed/Footnote';
import Header from '../_themed/Header';
import ItemGrid from '../_themed/ItemGrid';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { ThemedText } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import Figure from './Figure';
import { figureSize, LayoutProps, statColumns } from './layout';

// A rounded panel, a pill eyebrow, a large light heading, and cards with the label on
// top and the figure at the bottom. The sizes are the design's own, so they do not come from
// stylingConsts.
// The design's 79px figures over the 258px cards of four figures on a 1,200px widget.
const FIGURES = { share: 30.7, min: 48, max: 156 };

const Friendly = ({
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
  const { card, text } = surface;
  const muted = grey(surface, 'small');
  // A lone figure sits beside its label, as in the design; on a phone it stacks like the
  // others, as beside its label it would get half the width.
  const single = stats.length === 1 && size !== 'phone';
  const { width: listWidth, ref: listRef } =
    useElementWidth<HTMLUListElement>();
  const columns = statColumns(stats.length, size);
  const gap = size === 'desktop' ? 24 : 20;
  const cardPadding = fluidValue(20, 2.2, 32, width);
  const figureFontSize = figureSize({
    listWidth,
    columns,
    gap,
    padding: cardPadding,
    row: single,
    sizing: FIGURES,
    stats,
  });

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
      <Box mt={fluid(48, 7, 112, width)}>
        <ItemGrid
          ref={listRef}
          columns={columns}
          columnGap={`${gap}px`}
          rowGap="12px"
        >
          {stats.map((stat) => (
            <Box
              as="li"
              key={stat.key}
              display="flex"
              flexDirection={single ? 'row-reverse' : 'column-reverse'}
              justifyContent="space-between"
              alignItems={single ? 'flex-end' : 'stretch'}
              gap="24px"
              minHeight={
                single
                  ? undefined
                  : size === 'phone'
                  ? '240px'
                  : fluid(260, 26, 380, width)
              }
              p={`${cardPadding}px`}
              borderRadius="16px"
              bgColor={card}
            >
              <Figure
                figure={stat.figure}
                textStyle={{
                  font: fonts.display,
                  size: figureFontSize,
                  lineHeight: '0.9',
                  letterSpacing: '-0.05em',
                  color: surface.figure,
                }}
              />
              <Box>
                {stat.label && (
                  <ThemedText
                    textStyle={{
                      font: fonts.text,
                      size: width <= 480 ? '14px' : '16px',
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
                      size: '15px',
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

export default Friendly;
