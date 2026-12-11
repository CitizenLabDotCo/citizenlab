import React from 'react';

import { Icon } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import Header from '../_themed/Header';
import ItemGrid from '../_themed/ItemGrid';
import ItemLink from '../_themed/ItemLink';
import { mix } from '../_themed/palette';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { itemsGap } from '../_themed/spacing';
import { ThemedText, ThemedTitle } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { cardColumns, LayoutProps } from './layout';

// The colours come in as custom properties, so hover can change them.
const Card = styled(ItemLink)`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 16px;
  align-content: space-between;
  height: 100%;
  padding: 20px;
  border-radius: 12px;
  color: inherit;
  text-decoration: none;
  background: var(--way-fill);

  &:hover,
  &:focus-visible {
    background: var(--way-hover);
    color: inherit;
    text-decoration: none;
  }

  .way-arrow {
    transform: rotate(-45deg);
  }

  &:hover .way-arrow {
    transform: rotate(-45deg) translateX(2px);
  }

  @media (prefers-reduced-motion: no-preference) {
    transition: background-color 0.2s;

    .way-arrow {
      transition: transform 0.2s;
    }
  }
`;

// A grid of link cards, the arrow pointing up and out. The sizes are the design's own.
const Calm = ({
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
      <div style={{ marginTop: hasHeader ? itemsGap(widgetTheme, width) : 0 }}>
        <ItemGrid
          columns={cardColumns(ways.length, size)}
          columnGap="12px"
          rowGap="12px"
        >
          {ways.map((way) => (
            <li key={way.key}>
              <Card
                target={way.target}
                style={
                  {
                    rowGap: size === 'phone' ? '24px' : '40px',
                    columnGap: '16px',
                    minHeight: {
                      phone: undefined,
                      tablet: '168px',
                      desktop: '184px',
                    }[size],
                    '--way-fill': surface.card,
                    '--way-hover': mix(surface.card, 94, surface.text),
                  } as React.CSSProperties
                }
              >
                <ThemedText
                  aria-hidden
                  textStyle={{
                    font: fonts.text,
                    size: '14px',
                    lineHeight: '20px',
                    weight: 500,
                    color: grey(surface, 'small'),
                  }}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {way.number}
                </ThemedText>
                {way.target ? (
                  <span
                    className="way-arrow"
                    aria-hidden
                    style={{ display: 'flex' }}
                  >
                    <Icon
                      name="arrow-right"
                      width="16px"
                      height="16px"
                      fill={surface.text}
                    />
                  </span>
                ) : (
                  <span />
                )}
                <div style={{ gridColumn: '1 / -1' }}>
                  <ThemedTitle
                    as="h3"
                    textStyle={{
                      font: fonts.text,
                      size: '20px',
                      lineHeight: '24px',
                      weight: 500,
                      letterSpacing: '-0.01em',
                      color: surface.text,
                    }}
                    style={{ marginBottom: '8px' }}
                  >
                    {way.title}
                  </ThemedTitle>
                  {way.text && (
                    <ThemedText
                      textStyle={{
                        font: fonts.reading,
                        size: '18px',
                        lineHeight: '28px',
                        color: grey(surface, 'body'),
                      }}
                      style={{ maxWidth: '36ch' }}
                    >
                      {way.text}
                    </ThemedText>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ItemGrid>
      </div>
    </Panel>
  );
};

export default Calm;
