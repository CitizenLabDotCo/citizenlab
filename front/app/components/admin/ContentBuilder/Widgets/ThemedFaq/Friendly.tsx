import React from 'react';

import { Box, Icon } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import fluid, { fluidValue } from '../_themed/fluid';
import Header from '../_themed/Header';
import { mix } from '../_themed/palette';
import Panel from '../_themed/Panel';
import { itemsGap } from '../_themed/spacing';
import { ThemedText } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { LayoutProps } from './layout';

// A native disclosure: keyboard, screen readers and pages without scripts get it for free.
// The open row is a shade darker.
const Item = styled.details<{ fill: string; openFill: string }>`
  border-radius: 16px;
  background: ${({ fill }) => fill};

  &[open] {
    background: ${({ openFill }) => openFill};
  }

  @media (prefers-reduced-motion: no-preference) {
    transition: background-color 0.3s;
  }
`;

const Summary = styled(ThemedText)`
  cursor: pointer;
  list-style: none;

  &::-webkit-details-marker {
    display: none;
  }
`;

// The plus before the question turns into a cross when the answer is open.
const Plus = styled.span`
  display: inline-flex;
  vertical-align: middle;
  margin-inline-end: 20px;

  ${Item}[open] & {
    transform: rotate(45deg);
  }

  @media (prefers-reduced-motion: no-preference) {
    transition: transform 0.4s;
  }
`;

// Rounded rows, the question large with a plus before it. The sizes are the design's own.
const Friendly = ({
  widgetTheme,
  surface,
  fonts,
  width,
  eyebrow,
  title,
  titleHighlight,
  questions,
}: LayoutProps) => {
  const hasHeader = !!(eyebrow || title || titleHighlight);
  const questionSize = fluidValue(26, 3.2, 48, width);
  const iconSize = `${0.7 * questionSize}px`;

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
        mt={hasHeader ? itemsGap(widgetTheme, width) : '0'}
        display="flex"
        flexDirection="column"
        gap="8px"
      >
        {questions.map((item) => (
          <Item
            key={item.key}
            fill={surface.card}
            openFill={mix(surface.card, 90, surface.text)}
            style={{ paddingInline: fluid(20, 2.6, 36, width) }}
          >
            <Summary
              as="summary"
              textStyle={{
                font: fonts.display,
                size: `${questionSize}px`,
                lineHeight: '1.05',
                letterSpacing: '-0.04em',
                color: surface.text,
              }}
              style={{ paddingBlock: fluid(20, 2.4, 32, width) }}
            >
              <Plus aria-hidden>
                <Icon
                  name="plus"
                  width={iconSize}
                  height={iconSize}
                  fill={surface.text}
                />
              </Plus>
              {item.question}
            </Summary>
            {item.answer && (
              <ThemedText
                textStyle={{
                  font: fonts.reading,
                  size: '20px',
                  lineHeight: '28px',
                  color: grey(surface, 'body'),
                }}
                style={{
                  maxWidth: '64ch',
                  paddingBottom: '32px',
                  // Under the question, past the plus.
                  paddingInlineStart: `calc(${iconSize} + 20px)`,
                }}
              >
                {item.answer}
              </ThemedText>
            )}
          </Item>
        ))}
      </Box>
    </Panel>
  );
};

export default Friendly;
