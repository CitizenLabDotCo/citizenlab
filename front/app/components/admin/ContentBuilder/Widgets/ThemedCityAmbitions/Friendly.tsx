import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import fluid from '../_themed/fluid';
import Footnote from '../_themed/Footnote';
import Header from '../_themed/Header';
import { mix } from '../_themed/palette';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { itemsGap } from '../_themed/spacing';
import { ThemedText, ThemedTitle } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { cardSpans } from './ambitions';
import { LayoutProps } from './layout';
import Percentage from './Percentage';
import ProgressBar from './ProgressBar';

// Cards lift a little on hover, as the design's cards do.
const Card = styled.li`
  display: flex;
  flex-direction: column;
  border-radius: 16px;

  @media (prefers-reduced-motion: no-preference) {
    transition: transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1);

    &:hover {
      transform: translateY(-4px);
    }
  }
`;

// Rounded cards: a status pill, the commitment, and its percentage large at the bottom over
// a bar. The sizes are the design's own.
const Friendly = ({
  widgetTheme,
  surface,
  fonts,
  width,
  eyebrow,
  title,
  titleHighlight,
  intro,
  footnote,
  ambitions,
}: LayoutProps) => {
  const size = sizeOf(width);
  const spans = cardSpans(ambitions.length, size);
  const hasHeader = !!(eyebrow || title || titleHighlight || intro);
  const minHeight =
    size === 'phone'
      ? '240px'
      : ambitions.length === 5
      ? fluid(300, 30, 420, width)
      : fluid(340, 36, 480, width);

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
        intro={intro}
      />
      <Box
        as="ul"
        m="0"
        p="0"
        mt={hasHeader ? itemsGap(widgetTheme, width) : '0'}
        style={{
          listStyle: 'none',
          display: 'grid',
          gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
          gap:
            size === 'desktop' ? '24px' : size === 'tablet' ? '20px' : '12px',
        }}
      >
        {ambitions.map((ambition, index) => (
          <Card
            key={ambition.key}
            style={{
              gridColumn: `span ${spans[index]}`,
              minHeight,
              padding: fluid(20, 2.2, 32, width),
              background: surface.card,
            }}
          >
            {ambition.status && (
              <Box alignSelf="flex-start" mb="24px">
                <ThemedText
                  textStyle={{
                    font: fonts.text,
                    size: '14px',
                    lineHeight: '20px',
                    color: surface.text,
                  }}
                  style={{
                    padding: '4px 12px',
                    borderRadius: '999px',
                    background: mix(surface.panel, 70, surface.card),
                  }}
                >
                  {ambition.status}
                </ThemedText>
              </Box>
            )}
            <ThemedTitle
              as="h3"
              textStyle={{
                font: fonts.display,
                size: fluid(24, 2.4, 34, width),
                lineHeight: '1.05',
                letterSpacing: '-0.035em',
                color: surface.text,
              }}
              style={{ marginBottom: '12px' }}
            >
              {ambition.title}
            </ThemedTitle>
            {ambition.description && (
              <ThemedText
                textStyle={{
                  font: fonts.reading,
                  size: '16px',
                  lineHeight: '24px',
                  color: grey(surface, 'body'),
                }}
                style={{ maxWidth: '38ch' }}
              >
                {ambition.description}
              </ThemedText>
            )}
            <Box mt="auto" pt="24px">
              <Percentage
                progress={ambition.progress}
                textStyle={{
                  font: fonts.display,
                  size: fluid(48, 6, 92, width),
                  lineHeight: '0.9',
                  letterSpacing: '-0.05em',
                  color: surface.number,
                }}
                signSize="0.4em"
              />
              <ProgressBar
                progress={ambition.progress}
                height="8px"
                radius="999px"
                track={mix(surface.text, 14, surface.card)}
                fill={surface.accent}
                marginTop="16px"
              />
            </Box>
          </Card>
        ))}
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
