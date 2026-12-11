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

// A banner: the status, title and text on the left, the button at the bottom right. Stacked
// when narrow. The sizes are the design's own.
const Calm = (props: LayoutProps) => {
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

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      <Box
        style={{
          display: 'grid',
          gridTemplateColumns: desktop ? 'minmax(0, 1fr) auto' : '1fr',
          gap: desktop ? '48px' : '32px',
          alignItems: 'end',
        }}
      >
        <div>
          {(props.label || props.timeLeft) && (
            <Box mb="20px">
              <StatusLine {...props} />
            </Box>
          )}
          <ThemedTitle
            textStyle={{
              font: fonts.text,
              size: fluid(30, 3.7, 52, width),
              lineHeight: '1.08',
              weight: 500,
              letterSpacing: '-0.025em',
              color: surface.text,
            }}
            style={{ maxWidth: '20ch' }}
          >
            {title}
          </ThemedTitle>
          {text && (
            <ThemedText
              textStyle={{
                font: fonts.reading,
                size: '20px',
                lineHeight: '28px',
                color: grey(surface, 'body'),
              }}
              style={{ maxWidth: '48ch', marginTop: '20px' }}
            >
              {text}
            </ThemedText>
          )}
        </div>
        <div>
          <LinkButton
            widgetTheme={widgetTheme}
            surface={surface}
            fonts={fonts}
            label={buttonLabel}
            target={target}
          />
        </div>
      </Box>
    </Panel>
  );
};

export default Calm;
