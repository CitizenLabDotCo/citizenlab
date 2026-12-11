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

// The project's title large on the left, the text and button in the right column under it.
// Stacked when narrow. The sizes are the design's own.
const Friendly = (props: LayoutProps) => {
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
  const desktop = sizeOf(width) === 'desktop';
  const area = (gridColumn: string, gridRow: number) =>
    desktop ? { gridColumn, gridRow } : undefined;

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      <Box
        style={
          desktop
            ? {
                display: 'grid',
                gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
                columnGap: '24px',
              }
            : undefined
        }
      >
        <Box style={area('1 / -1', 1)}>
          <Box mb={props.label || props.timeLeft ? '48px' : '0'}>
            <StatusLine {...props} />
          </Box>
        </Box>
        <Box style={area('1 / 9', 2)}>
          <ThemedTitle
            textStyle={{
              font: fonts.display,
              size: fluid(32, 5, 76, width),
              lineHeight: '0.98',
              letterSpacing: '-0.045em',
              color: surface.text,
            }}
            style={{ maxWidth: '18ch' }}
          >
            {title}
          </ThemedTitle>
        </Box>
        {text && (
          <Box
            style={
              desktop ? { ...area('9 / -1', 2), alignSelf: 'end' } : undefined
            }
            mt={desktop ? '0' : '28px'}
          >
            <ThemedText
              textStyle={{
                font: fonts.reading,
                size: '20px',
                lineHeight: '28px',
                color: grey(surface, 'body'),
              }}
              style={{ maxWidth: '38ch' }}
            >
              {text}
            </ThemedText>
          </Box>
        )}
        <Box
          style={area(text ? '9 / -1' : '1 / -1', 3)}
          mt={text ? '24px' : '32px'}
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

export default Friendly;
