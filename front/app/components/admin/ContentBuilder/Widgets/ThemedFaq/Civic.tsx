import React from 'react';

import { Box, Icon } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import fluid from '../_themed/fluid';
import Header from '../_themed/Header';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { itemsGap } from '../_themed/spacing';
import { ThemedText } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { LayoutProps } from './layout';

// A native disclosure: keyboard, screen readers and pages without scripts get it for free.
const Item = styled.details<{ line: string }>`
  border-top: 1px solid ${({ line }) => line};
`;

const Summary = styled(ThemedText)`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 36px;
  column-gap: 24px;
  align-items: center;
  padding: 24px 0;
  cursor: pointer;
  list-style: none;

  &::-webkit-details-marker {
    display: none;
  }
`;

// A square box at the end, filled in the text colour while the answer is open.
const Toggle = styled.span<{ line: string; text: string; panel: string }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px solid ${({ line }) => line};

  svg {
    fill: ${({ text }) => text};
  }

  ${Item}[open] & {
    background: ${({ text }) => text};
    border-color: ${({ text }) => text};

    svg {
      fill: ${({ panel }) => panel};
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    transition: background-color 0.25s, border-color 0.25s;
  }
`;

// On a wide widget the questions line up with the heading, past the label column.
const Indent = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 9fr);
  column-gap: 24px;
`;

// Questions under hairlines, a serif question and a square toggle. The sizes are the
// design's own.
const Civic = ({
  widgetTheme,
  surface,
  fonts,
  width,
  eyebrow,
  title,
  titleHighlight,
  questions,
}: LayoutProps) => {
  const desktop = sizeOf(width) === 'desktop';
  const hasHeader = !!(eyebrow || title || titleHighlight);
  const line = grey(surface, 'line');

  const list = (
    <Box>
      {questions.map((item) => (
        <Item key={item.key} line={line}>
          <Summary
            as="summary"
            textStyle={{
              font: fonts.display,
              size: fluid(20, 2.2, 30, width),
              lineHeight: '1.1',
              letterSpacing: '-0.02em',
              color: surface.text,
            }}
          >
            <span>{item.question}</span>
            <Toggle
              aria-hidden
              line={line}
              text={surface.text}
              panel={surface.panel}
            >
              <Icon name="plus" width="16px" height="16px" />
            </Toggle>
          </Summary>
          {item.answer && (
            <ThemedText
              textStyle={{
                font: fonts.reading,
                size: '18px',
                lineHeight: '26px',
                color: grey(surface, 'body'),
              }}
              style={{
                maxWidth: '60ch',
                paddingBottom: '28px',
                paddingInlineEnd: '56px',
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
      <Header
        widgetTheme={widgetTheme}
        surface={surface}
        fonts={fonts}
        width={width}
        eyebrow={eyebrow}
        title={title}
        titleHighlight={titleHighlight}
      />
      <Box mt={hasHeader ? itemsGap(widgetTheme, width) : '0'}>
        {desktop ? (
          <Indent>
            <span />
            {list}
          </Indent>
        ) : (
          list
        )}
      </Box>
    </Panel>
  );
};

export default Civic;
