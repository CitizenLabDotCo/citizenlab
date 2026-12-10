import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import useElementWidth from 'hooks/useElementWidth';

import fluid from '../_themed/fluid';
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

// On a wide widget the eyebrow takes the first three of twelve columns and the heading
// the rest.
const Header = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 9fr);
  column-gap: 24px;
  align-items: start;
`;

// A band in the strict grid of a printed report: a label column, a serif heading with
// its ending in italics, and figures divided by a hairline on top instead of cards. The
// sizes are the design's own, so they do not come from stylingConsts.
// The design's 84px figures over the 258px columns of four figures on a 1,200px widget.
const FIGURES = { share: 32.6, min: 48, max: 168 };

const Civic = ({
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
  const { panel, text, greys } = surface;
  const muted = mix(text, greys.small, panel);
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
    suffixScale: 0.4,
  });

  const eyebrowText = eyebrow && (
    <Box display="flex" alignItems="center">
      <Box
        width="8px"
        height="8px"
        mr="10px"
        flex="0 0 auto"
        bgColor={surface.mark}
      />
      <ThemedText
        textStyle={{
          font: fonts.text,
          size: '16px',
          lineHeight: '20px',
          color: text,
        }}
      >
        {eyebrow}
      </ThemedText>
    </Box>
  );

  const titleText = (title || titleHighlight) && (
    <ThemedTitle
      textStyle={{
        font: fonts.display,
        size: fluid(36, 5.2, 80, width),
        weight: 500,
        lineHeight: '1',
        letterSpacing: '-0.02em',
        color: text,
      }}
      style={{ maxWidth: '20ch' }}
    >
      {title}
      {title && titleHighlight && ' '}
      {titleHighlight && <i>{titleHighlight}</i>}
    </ThemedTitle>
  );

  const minHeight = {
    desktop: fluid(240, 24, 360, width),
    tablet: fluid(260, 34, 360, width),
    phone: undefined,
  }[size];

  return (
    <Box
      bgColor={panel}
      px={size === 'phone' ? '16px' : fluid(24, 4, 64, width)}
      py={
        size === 'phone' ? fluid(64, 16, 96, width) : fluid(64, 8, 120, width)
      }
    >
      {size === 'desktop' && eyebrowText ? (
        <Header>
          {eyebrowText}
          {titleText}
        </Header>
      ) : (
        <>
          {eyebrowText && <Box mb="24px">{eyebrowText}</Box>}
          {titleText}
        </>
      )}
      <Box mt={size === 'phone' ? '48px' : fluid(40, 5, 72, width)}>
        <StatList ref={listRef} columns={columns} columnGap={`${gap}px`}>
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
              borderTop={`1px solid ${mix(text, greys.line, panel)}`}
            >
              <Figure
                figure={stat.figure}
                suffix={stat.suffix}
                suffixScale={0.4}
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
          style={{ marginTop: '56px' }}
        >
          {footnote}
        </ThemedText>
      )}
    </Box>
  );
};

export default Civic;
