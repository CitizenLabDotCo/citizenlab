import React from 'react';

import { Box, Icon } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import fluid from '../_themed/fluid';
import Header from '../_themed/Header';
import ItemLink from '../_themed/ItemLink';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { itemsGap } from '../_themed/spacing';
import { ThemedText, ThemedTitle } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { LayoutProps, rowGrid } from './layout';

// On hover a fill rises from the bottom, the text takes the panel's colour, the title slides
// right and the arrow box fills. The colours come in as custom properties.
const Row = styled(ItemLink)`
  position: relative;
  display: grid;
  column-gap: 24px;
  align-items: center;
  border-top: 1px solid var(--way-line);
  color: var(--way-text);
  text-decoration: none;

  &::before {
    content: '';
    position: absolute;
    inset: 0 -12px;
    background: var(--way-fill);
    transform: scaleY(0);
    transform-origin: bottom;
    z-index: 0;
  }

  & > * {
    position: relative;
    z-index: 1;
  }

  .way-number,
  .way-title,
  .way-text,
  .way-arrow svg {
    color: var(--way-text);
    fill: var(--way-text);
  }

  .way-arrow {
    border: 1px solid var(--way-line);
  }

  @media (prefers-reduced-motion: no-preference) {
    &::before,
    .way-title,
    .way-arrow,
    .way-arrow svg {
      transition: transform 0.5s, background-color 0.5s, color 0.5s;
    }
  }

  &:hover,
  &:focus-visible {
    color: var(--way-on-fill);
    text-decoration: none;

    &::before {
      transform: scaleY(1);
    }

    .way-title,
    .way-text {
      color: var(--way-on-fill);
    }

    .way-title {
      transform: translateX(var(--way-slide));
    }

    .way-number {
      color: var(--way-accent);
    }

    .way-arrow {
      background: var(--way-accent);
      border-color: var(--way-accent);
    }

    .way-arrow svg {
      fill: var(--way-fill);
      transform: rotate(-45deg);
    }
  }
`;

// A large index, one row per way under a hairline, in the serif face. The sizes are the
// design's own.
const Civic = ({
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
        style={{ listStyle: 'none' }}
      >
        {ways.map((way) => (
          <li key={way.key}>
            <Row
              target={way.target}
              style={
                {
                  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                  paddingBlock: fluid(24, 3, 44, width),
                  '--way-line': grey(surface, 'line'),
                  '--way-text': surface.text,
                  '--way-fill': surface.button.background,
                  '--way-on-fill': surface.button.label,
                  '--way-accent': surface.accent,
                  '--way-slide': fluid(8, 1.2, 20, width),
                } as React.CSSProperties
              }
            >
              <ThemedText
                className="way-number"
                aria-hidden
                textStyle={{
                  font: fonts.display,
                  size: '16px',
                  lineHeight: '20px',
                  color: surface.text,
                }}
                style={parts.number}
              >
                {way.number}
              </ThemedText>
              <ThemedTitle
                className="way-title"
                as="h3"
                textStyle={{
                  font: fonts.display,
                  size: fluid(30, 4.6, 72, width),
                  lineHeight: '0.98',
                  letterSpacing: '-0.02em',
                  color: surface.text,
                }}
                style={{
                  ...parts.title,
                  marginTop: size === 'phone' ? '28px' : undefined,
                }}
              >
                {way.title}
              </ThemedTitle>
              {way.text && (
                <ThemedText
                  className="way-text"
                  textStyle={{
                    font: fonts.reading,
                    size: '16px',
                    lineHeight: '24px',
                    color: grey(surface, 'body'),
                  }}
                  style={{
                    ...parts.text,
                    maxWidth: size === 'tablet' ? '44ch' : '30ch',
                    marginTop: size === 'tablet' ? '12px' : undefined,
                  }}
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
                  style={parts.arrow}
                >
                  <Icon name="arrow-right" width="20px" height="20px" />
                </Box>
              )}
            </Row>
          </li>
        ))}
      </Box>
    </Panel>
  );
};

export default Civic;
