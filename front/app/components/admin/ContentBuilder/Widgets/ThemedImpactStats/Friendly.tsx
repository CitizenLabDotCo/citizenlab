import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import useElementWidth from 'hooks/useElementWidth';

import fluid, { fluidValue } from '../_themed/fluid';
import { mix } from '../_themed/palette';
import { ThemedText, ThemedTitle } from '../_themed/ThemedText';

import Figure from './Figure';
import {
  figureSize,
  LayoutProps,
  sizeOf,
  statColumns,
  StatList,
} from './layout';

// A marker stroke behind the words, in the colours of the combination picked.
const Highlight = styled.span<{ fill: string; textColor: string }>`
  color: ${({ textColor }) => textColor};
  padding: 0 0.12em;
  margin: 0 -0.12em;
  background: linear-gradient(${({ fill }) => fill}, ${({ fill }) => fill}) 0
    62% / 100% 0.78em no-repeat;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
`;

// A rounded panel, a pill eyebrow, a large light heading, and cards with the label on
// top and the figure at the bottom. The sizes are the design's own, so they do not come from
// stylingConsts.
// The design's 79px figures over the 258px cards of four figures on a 1,200px widget.
const FIGURES = { share: 30.7, min: 48, max: 156 };

const Friendly = ({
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
  const { panel, card, text, greys } = surface;
  const muted = mix(text, greys.small, panel);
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
    suffixScale: 0.4,
  });

  return (
    <Box
      bgColor={panel}
      borderRadius={fluid(16, 2, 28, width)}
      px={fluid(24, 4, 64, width)}
      py={fluid(40, 5, 80, width)}
    >
      {eyebrow && (
        <Box
          display="inline-flex"
          mb="32px"
          px="14px"
          py="6px"
          borderRadius="999px"
          bgColor={card}
        >
          <ThemedText
            textStyle={{
              font: fonts.text,
              size: '15px',
              lineHeight: '20px',
              color: text,
            }}
          >
            {eyebrow}
          </ThemedText>
        </Box>
      )}
      {(title || titleHighlight) && (
        <ThemedTitle
          textStyle={{
            font: fonts.display,
            size: fluid(36, 5.6, 88, width),
            lineHeight: '0.98',
            letterSpacing: '-0.045em',
            color: text,
          }}
          style={{ maxWidth: '16ch' }}
        >
          {title}
          {title && titleHighlight && ' '}
          {titleHighlight && (
            <Highlight
              fill={surface.highlightFill}
              textColor={surface.highlightText}
            >
              {titleHighlight}
            </Highlight>
          )}
        </ThemedTitle>
      )}
      <Box mt={fluid(48, 7, 112, width)}>
        <StatList
          ref={listRef}
          columns={columns}
          columnGap={`${gap}px`}
          style={{ rowGap: '12px' }}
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
                suffix={stat.suffix}
                suffixScale={0.4}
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
        </StatList>
      </Box>
      {footnote && (
        <ThemedText
          textStyle={{
            font: fonts.text,
            size: '14px',
            lineHeight: '20px',
            color: muted,
          }}
          style={{ marginTop: '40px' }}
        >
          {footnote}
        </ThemedText>
      )}
    </Box>
  );
};

export default Friendly;
