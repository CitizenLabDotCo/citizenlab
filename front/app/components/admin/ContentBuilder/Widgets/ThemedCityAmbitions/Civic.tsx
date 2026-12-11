import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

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

// No cards: columns under a hairline, the status as plain text, a large serif percentage at
// the bottom over a thin bar. The sizes are the design's own.
const Civic = ({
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
      ? undefined
      : size === 'tablet'
      ? fluid(260, 34, 360, width)
      : ambitions.length === 5
      ? fluid(300, 30, 420, width)
      : fluid(320, 34, 460, width);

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
          columnGap: { desktop: '24px', tablet: '20px', phone: '16px' }[size],
        }}
      >
        {ambitions.map((ambition, index) => (
          <Box
            as="li"
            key={ambition.key}
            display="flex"
            flexDirection="column"
            pt="20px"
            pb="40px"
            borderTop={`1px solid ${grey(surface, 'line')}`}
            style={{ gridColumn: `span ${spans[index]}`, minHeight }}
          >
            {ambition.status && (
              <ThemedText
                textStyle={{
                  font: fonts.text,
                  size: '16px',
                  lineHeight: '20px',
                  color: surface.text,
                }}
                style={{ marginBottom: '24px' }}
              >
                {ambition.status}
              </ThemedText>
            )}
            <ThemedTitle
              as="h3"
              textStyle={{
                font: fonts.display,
                size: fluid(24, 2.6, 36, width),
                lineHeight: '1.05',
                letterSpacing: '-0.02em',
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
                style={{ maxWidth: '36ch' }}
              >
                {ambition.description}
              </ThemedText>
            )}
            <Box mt="auto" pt={size === 'phone' ? '48px' : '24px'}>
              <Percentage
                progress={ambition.progress}
                textStyle={{
                  font: fonts.display,
                  size: fluid(48, 6.4, 104, width),
                  lineHeight: '0.9',
                  letterSpacing: '-0.02em',
                  color: surface.number,
                }}
                signSize="0.4em"
              />
              <ProgressBar
                progress={ambition.progress}
                height="2px"
                radius="0"
                track={mix(surface.text, 14, surface.panel)}
                fill={surface.accent}
                marginTop="20px"
              />
            </Box>
          </Box>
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

export default Civic;
