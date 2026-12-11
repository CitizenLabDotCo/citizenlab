import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import fluid from '../_themed/fluid';
import LinkButton from '../_themed/LinkButton';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { ThemedText, ThemedTitle } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import { LayoutProps } from './layout';
import StatusLine from './StatusLine';

// On the page grid: the status in the first three columns, the serif title beside it, the
// text and button under the title. Stacked when narrow. The sizes are the design's own.
const Civic = (props: LayoutProps) => {
  const {
    widgetTheme,
    surface,
    fonts,
    width,
    title,
    text,
    buttonLabel,
    target,
  } = props;
  const size = sizeOf(width);
  const desktop = size === 'desktop';
  const hasStatus = !!(props.label || props.timeLeft);
  // Narrow, the text and button keep to the first seven of eight columns on a tablet.
  const narrowColumn = size === 'tablet' ? '1 / 8' : '1 / -1';
  const area = (wide: string, narrow: string, gridRow: number) => ({
    gridColumn: desktop ? wide : narrow,
    gridRow,
  });
  const row = (wideRow: number) => (desktop ? wideRow : wideRow + 1);

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      <Box
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${desktop ? 12 : 8}, minmax(0, 1fr))`,
          columnGap: '24px',
        }}
      >
        {hasStatus && (
          <Box style={area('1 / 4', '1 / -1', 1)} mb={desktop ? '0' : '24px'}>
            <StatusLine {...props} />
          </Box>
        )}
        <Box style={area('4 / -1', '1 / -1', row(1))}>
          <ThemedTitle
            textStyle={{
              font: fonts.display,
              size: fluid(28, 3.6, 56, width),
              lineHeight: '1',
              letterSpacing: '-0.02em',
              color: surface.text,
            }}
            style={{ maxWidth: '20ch' }}
          >
            {title}
          </ThemedTitle>
        </Box>
        {text && (
          <Box style={area('4 / 10', narrowColumn, row(2))} mt="24px">
            <ThemedText
              textStyle={{
                font: fonts.reading,
                size: '20px',
                lineHeight: '28px',
                color: grey(surface, 'body'),
              }}
              style={{ maxWidth: '48ch' }}
            >
              {text}
            </ThemedText>
          </Box>
        )}
        <Box
          style={area(text ? '4 / 10' : '1 / -1', narrowColumn, row(3))}
          mt="32px"
        >
          <LinkButton
            widgetTheme={widgetTheme}
            surface={surface}
            fonts={fonts}
            label={buttonLabel}
            target={target}
          />
        </Box>
      </Box>
    </Panel>
  );
};

export default Civic;
