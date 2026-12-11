import React from 'react';

import { Box, Icon } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import Header from '../_themed/Header';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { itemsGap } from '../_themed/spacing';
import { ThemedText } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { LayoutProps } from './layout';

// A native disclosure: keyboard, screen readers and pages without scripts get it for free.
const Item = styled.details<{ line: string }>`
  & + & {
    border-top: 1px solid ${({ line }) => line};
  }
`;

const Summary = styled(ThemedText)`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 32px;
  column-gap: 16px;
  align-items: center;
  padding: 20px 0;
  cursor: pointer;
  list-style: none;

  &::-webkit-details-marker {
    display: none;
  }
`;

// A round button-like plus at the end, turned into a cross when the answer is open.
const Plus = styled.span<{ fill: string }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${({ fill }) => fill};

  ${Item}[open] & {
    transform: rotate(45deg);
  }

  @media (prefers-reduced-motion: no-preference) {
    transition: transform 0.3s;
  }
`;

// On a wide widget the header takes the left third and the questions the rest.
const Columns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 1fr) minmax(0, 7fr);
  column-gap: 12px;
  align-items: start;
`;

// One card holding every question, divided by hairlines. The sizes are the design's own.
const Calm = ({
  widgetTheme,
  surface,
  fonts,
  width,
  eyebrow,
  title,
  titleHighlight,
  questions,
}: LayoutProps) => {
  const size = sizeOf(width);
  const phone = size === 'phone';
  const hasHeader = !!(eyebrow || title || titleHighlight);

  const header = (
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
  const list = (
    <Box
      px={phone ? '20px' : '24px'}
      borderRadius="12px"
      bgColor={surface.card}
    >
      {questions.map((item) => (
        <Item key={item.key} line={grey(surface, 'line')}>
          <Summary
            as="summary"
            textStyle={{
              font: fonts.text,
              size: phone ? '16px' : '20px',
              lineHeight: phone ? '24px' : '28px',
              weight: 500,
              letterSpacing: '-0.01em',
              color: surface.text,
            }}
          >
            <span>{item.question}</span>
            <Plus aria-hidden fill={surface.panel}>
              <Icon
                name="plus"
                width="16px"
                height="16px"
                fill={surface.text}
              />
            </Plus>
          </Summary>
          {item.answer && (
            <ThemedText
              textStyle={{
                font: fonts.reading,
                size: '18px',
                lineHeight: '28px',
                color: grey(surface, 'body'),
              }}
              style={{
                maxWidth: '56ch',
                paddingBottom: '24px',
                paddingInlineEnd: phone ? '0' : '48px',
              }}
            >
              {item.answer}
            </ThemedText>
          )}
        </Item>
      ))}
    </Box>
  );

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      {size === 'desktop' && hasHeader ? (
        <Columns>
          {header}
          <span />
          {list}
        </Columns>
      ) : (
        <>
          {header}
          <Box mt={hasHeader ? itemsGap(widgetTheme, width) : '0'}>{list}</Box>
        </>
      )}
    </Panel>
  );
};

export default Calm;
