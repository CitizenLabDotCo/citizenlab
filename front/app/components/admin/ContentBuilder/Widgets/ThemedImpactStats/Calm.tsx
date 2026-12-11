import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import useElementWidth from 'hooks/useElementWidth';

import Footnote from '../_themed/Footnote';
import Header from '../_themed/Header';
import ItemGrid from '../_themed/ItemGrid';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { ThemedText } from '../_themed/ThemedText';
import { grey as greyOf } from '../_themed/view';

import Figure from './Figure';
import { figureSize, LayoutProps } from './layout';

// A lone last card takes the whole row.
const CalmStatList = styled(ItemGrid)`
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

// The heading and footnote beside the cards when wide, above and under them when narrow. The
// design's sizes, so they do not come from stylingConsts.
const Calm = ({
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
  });
  const { card, text } = surface;
  const grey = greyOf(surface, 'small');

  const heading = (
    <Header
      widgetTheme={widgetTheme}
      surface={surface}
      fonts={fonts}
      width={width}
      eyebrow={eyebrow}
      title={title}
      titleHighlight={titleHighlight}
    />
  );

  const cards = (
    <CalmStatList
      ref={listRef}
      columns={size === 'phone' ? 1 : 2}
      columnGap="12px"
      rowGap="12px"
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
    <Footnote widgetTheme={widgetTheme} surface={surface} fonts={fonts}>
      {footnote}
    </Footnote>
  );

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      {size === 'desktop' ? (
        <Columns>
          <Area area="heading">{heading}</Area>
          <Area area="cards">{cards}</Area>
          {footnoteText && <Area area="footnote">{footnoteText}</Area>}
        </Columns>
      ) : (
        <>
          {heading}
          <Box mt="32px">{cards}</Box>
          {footnoteText}
        </>
      )}
    </Panel>
  );
};

export default Calm;
