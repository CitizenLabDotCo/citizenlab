import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import useElementWidth from 'hooks/useElementWidth';

import fluid from '../_themed/fluid';
import { mix } from '../_themed/palette';
import { ThemedText, ThemedTitle } from '../_themed/ThemedText';

import Figure from './Figure';
import { figureSize, LayoutProps, sizeOf, StatList } from './layout';

// A lone last card takes the whole row.
const CalmStatList = styled(StatList)`
  gap: 12px;

  & > li:last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }
`;

// On a wide widget the heading and footnote take five of twelve columns on the left, and the
// cards the last six.
const Columns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 1fr) minmax(0, 6fr);
  grid-template-rows: auto 1fr;
  grid-template-areas:
    'heading . cards'
    'footnote . cards';
  column-gap: 12px;
`;

const Area = styled.div<{ area: string }>`
  grid-area: ${({ area }) => area};
`;

// The design's 53px figures over the 260px cards of four figures on a 1,200px widget. A
// lone last card spans the row but keeps the others' size.
const FIGURES = { share: 20.3, min: 36, max: 96 };

// The design's sizes, so they do not come from stylingConsts. In a heading, the opening
// words are grey and the highlighted ending takes the full text colour.
const Calm = ({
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
  const { width: listWidth, ref: listRef } =
    useElementWidth<HTMLUListElement>();
  const figureFontSize = figureSize({
    listWidth,
    // A lone figure's card spans the row.
    columns: size === 'phone' ? 1 : Math.min(stats.length, 2),
    gap: 12,
    padding: 20,
    // On a phone the figure sits beside its label.
    row: size === 'phone',
    sizing: FIGURES,
    stats,
    suffixScale: 0.5,
  });
  const { panel, card, text, greys } = surface;
  const grey = mix(text, greys.small, panel);

  const heading = (
    <Box>
      {eyebrow && (
        <Box display="flex" alignItems="center" gap="8px" mb="16px">
          <Box
            width="6px"
            height="6px"
            flex="0 0 auto"
            borderRadius="50%"
            bgColor={surface.mark}
          />
          <ThemedText
            textStyle={{
              font: fonts.text,
              size: '14px',
              lineHeight: '20px',
              weight: 500,
              color: mix(text, greys.eyebrow, panel),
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
            size: fluid(30, 3.7, 52, width),
            lineHeight: '1.08',
            weight: 500,
            letterSpacing: '-0.025em',
            color: titleHighlight ? mix(text, greys.heading, panel) : text,
          }}
          style={{ maxWidth: '20ch' }}
        >
          {title}
          {title && titleHighlight && ' '}
          {titleHighlight && (
            <Box as="span" color={text}>
              {titleHighlight}
            </Box>
          )}
        </ThemedTitle>
      )}
    </Box>
  );

  const cards = (
    <CalmStatList
      ref={listRef}
      columns={size === 'phone' ? 1 : 2}
      columnGap="12px"
    >
      {stats.map((stat) => (
        <Box
          as="li"
          key={stat.key}
          display="flex"
          flexDirection={size === 'phone' ? 'row-reverse' : 'column-reverse'}
          justifyContent="space-between"
          alignItems={size === 'phone' ? 'flex-end' : 'stretch'}
          gap={size === 'phone' ? '16px' : '32px'}
          minHeight={
            size === 'phone' ? undefined : size === 'tablet' ? '168px' : '184px'
          }
          p="20px"
          borderRadius="12px"
          bgColor={card}
        >
          <Figure
            figure={stat.figure}
            suffix={stat.suffix}
            suffixScale={0.5}
            suffixColor={grey}
            textStyle={{
              font: fonts.display,
              size: figureFontSize,
              lineHeight: '1',
              weight: 500,
              letterSpacing: '-0.03em',
              color: text,
            }}
          />
          <Box>
            {stat.label && (
              <ThemedText
                textStyle={{
                  font: fonts.text,
                  size: '14px',
                  lineHeight: '20px',
                  weight: 500,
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
                  italic: true,
                  color: grey,
                }}
              >
                {stat.subline}
              </ThemedText>
            )}
          </Box>
        </Box>
      ))}
    </CalmStatList>
  );

  const footnoteText = footnote && (
    <ThemedText
      textStyle={{
        font: fonts.text,
        size: '14px',
        lineHeight: '20px',
        color: grey,
      }}
    >
      {footnote}
    </ThemedText>
  );

  const paddingX = {
    desktop: fluid(40, 4.6, 64, width),
    tablet: '32px',
    phone: '20px',
  }[size];
  const paddingY = {
    desktop: fluid(56, 5.6, 80, width),
    tablet: fluid(48, 7, 64, width),
    phone: '40px',
  }[size];

  return (
    <Box bgColor={panel} borderRadius="20px" px={paddingX} py={paddingY}>
      {size === 'desktop' ? (
        <Columns>
          <Area area="heading">{heading}</Area>
          <Area area="cards">{cards}</Area>
          {footnoteText && (
            <Area area="footnote">
              <Box mt="20px">{footnoteText}</Box>
            </Area>
          )}
        </Columns>
      ) : (
        <>
          {heading}
          <Box mt="32px">{cards}</Box>
          {footnoteText && <Box mt="24px">{footnoteText}</Box>}
        </>
      )}
    </Box>
  );
};

export default Calm;
