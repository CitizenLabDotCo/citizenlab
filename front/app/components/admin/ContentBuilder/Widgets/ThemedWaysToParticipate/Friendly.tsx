import React from 'react';

import { Box, Icon, colors } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import fluid from '../_themed/fluid';
import Header from '../_themed/Header';
import ItemLink from '../_themed/ItemLink';
import { mix } from '../_themed/palette';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { itemsGap } from '../_themed/spacing';
import { ThemedText, ThemedTitle } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { LayoutProps, rowGrid } from './layout';

// The colours come in as custom properties, so hover can change them.
const Row = styled(ItemLink)`
  display: grid;
  column-gap: 24px;
  row-gap: 12px;
  align-items: center;
  border-radius: 16px;
  color: inherit;
  text-decoration: none;
  background: var(--way-fill);

  &:hover,
  &:focus-visible {
    background: var(--way-hover);
    color: inherit;
    text-decoration: none;
  }

  .way-arrow svg {
    @media (prefers-reduced-motion: no-preference) {
      transition: transform 0.5s;
    }
  }

  &:hover .way-arrow svg {
    transform: rotate(-45deg);
  }

  @media (prefers-reduced-motion: no-preference) {
    transition: background-color 0.3s;
  }
`;

// One column of full-width rounded rows, whatever the count. The sizes are the design's own.
const Friendly = ({
  widgetTheme,
  surface,
  fonts,
  width,
  eyebrow,
  title,
  titleHighlight,
  ways,
}: LayoutProps) => {
  const size = sizeOf(width);
  const { columns, parts } = rowGrid(size);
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
      <Box
        as="ul"
        m="0"
        p="0"
        mt={hasHeader ? itemsGap(widgetTheme, width) : '0'}
        display="flex"
        flexDirection="column"
        gap="8px"
        style={{ listStyle: 'none' }}
      >
        {ways.map((way) => (
          <li key={way.key}>
            <Row
              target={way.target}
              style={
                {
                  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                  padding: fluid(20, 2.6, 36, width),
                  '--way-fill': surface.card,
                  '--way-hover': mix(surface.card, 90, colors.black),
                } as React.CSSProperties
              }
            >
              <ThemedText
                aria-hidden
                textStyle={{
                  font: fonts.text,
                  size: '15px',
                  lineHeight: '20px',
                  color: surface.text,
                }}
                style={parts.number}
              >
                {way.number}
              </ThemedText>
              <ThemedTitle
                as="h3"
                textStyle={{
                  font: fonts.display,
                  size: fluid(28, 3.8, 56, width),
                  lineHeight: '1',
                  letterSpacing: '-0.04em',
                  color: surface.text,
                }}
                style={{
                  ...parts.title,
                  marginTop: size === 'phone' ? '24px' : undefined,
                }}
              >
                {way.title}
              </ThemedTitle>
              {way.text && (
                <ThemedText
                  textStyle={{
                    font: fonts.reading,
                    size: '16px',
                    lineHeight: '24px',
                    color: grey(surface, 'body'),
                  }}
                  style={{ ...parts.text, maxWidth: '32ch' }}
                >
                  {way.text}
                </ThemedText>
              )}
              {way.target && (
                <Box
                  className="way-arrow"
                  aria-hidden
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  width="44px"
                  height="44px"
                  borderRadius="50%"
                  bgColor={surface.button.background}
                  style={parts.arrow}
                >
                  <Icon
                    name="arrow-right"
                    width="20px"
                    height="20px"
                    fill={surface.button.label}
                  />
                </Box>
              )}
            </Row>
          </li>
        ))}
      </Box>
    </Panel>
  );
};

export default Friendly;
