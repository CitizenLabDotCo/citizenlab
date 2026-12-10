import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import fluid from '../_themed/fluid';
import { mix } from '../_themed/palette';
import { ThemedText, ThemedTitle } from '../_themed/ThemedText';

import Figure from './Figure';
import { LayoutProps, sizeOf, statColumns, StatList } from './layout';

// A marker stroke behind the words, the colour the design gives Secondary for text to sit on.
const Highlight = styled.span<{ fill: string }>`
  padding: 0 0.12em;
  margin: 0 -0.12em;
  background: linear-gradient(${({ fill }) => fill}, ${({ fill }) => fill}) 0
    62% / 100% 0.78em no-repeat;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
`;

// Rounded Soft panel, a pill eyebrow, a large light heading, and Pale cards with the label on
// top and the figure at the bottom. The sizes are the design's own, so they do not come from
// stylingConsts.
const Friendly = ({
  palette,
  fonts,
  width,
  eyebrow,
  title,
  titleHighlight,
  footnote,
  stats,
}: LayoutProps) => {
  const size = sizeOf(width);
  const { primary, text } = palette;
  const muted = mix(text, 80, primary.soft);
  const single = stats.length === 1;

  return (
    <Box
      bgColor={primary.soft}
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
          bgColor={primary.pale}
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
            <Highlight fill={palette.accentFill}>{titleHighlight}</Highlight>
          )}
        </ThemedTitle>
      )}
      <Box mt={fluid(48, 7, 112, width)}>
        <StatList
          columns={statColumns(stats.length, size)}
          columnGap={size === 'desktop' ? '24px' : '20px'}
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
              p={fluid(20, 2.2, 32, width)}
              borderRadius="16px"
              bgColor={primary.pale}
            >
              <Figure
                figure={stat.figure}
                suffix={stat.suffix}
                suffixScale={0.4}
                textStyle={{
                  font: fonts.display,
                  size: fluid(48, 6.6, 104, width),
                  lineHeight: '0.9',
                  letterSpacing: '-0.05em',
                  color: primary.deep,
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
