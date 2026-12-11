import React from 'react';

import fluid from '../_themed/fluid';
import { ThemedText } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import ChangeBox from './ChangeBox';
import { LayoutProps } from './layout';
import StoryGrid from './StoryGrid';

// A serif quote in the reading face, what changed in a plain card beside it. The sizes
// are the design's own.
const Calm = ({
  widgetTheme,
  surface,
  fonts,
  width,
  eyebrow,
  quote,
  who,
  changeLabel,
  change,
  link,
}: LayoutProps) => (
  <StoryGrid
    widgetTheme={widgetTheme}
    surface={surface}
    fonts={fonts}
    width={width}
    eyebrow={eyebrow}
    quoteEnd={8}
    quote={
      quote && (
        <ThemedText
          as="blockquote"
          textStyle={{
            font: fonts.reading,
            size: fluid(30, 3.8, 52, width),
            lineHeight: '1.15',
            letterSpacing: '-0.015em',
            color: surface.text,
          }}
          style={{ maxWidth: '24ch', textWrap: 'balance' }}
        >
          {quote}
        </ThemedText>
      )
    }
    who={
      who && (
        <ThemedText
          textStyle={{
            font: fonts.text,
            size: '14px',
            lineHeight: '20px',
            color: grey(surface, 'small'),
          }}
          style={{ marginTop: quote ? '20px' : undefined }}
        >
          {who}
        </ThemedText>
      )
    }
    box={
      (changeLabel || change || link) && (
        <ChangeBox
          widgetTheme={widgetTheme}
          surface={surface}
          fonts={fonts}
          width={width}
          label={changeLabel}
          text={change}
          link={link}
        />
      )
    }
  />
);

export default Calm;
