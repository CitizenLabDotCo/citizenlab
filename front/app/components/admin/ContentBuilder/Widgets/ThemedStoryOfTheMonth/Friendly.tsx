import React from 'react';

import fluid from '../_themed/fluid';
import { ThemedText } from '../_themed/ThemedText';
import { grey } from '../_themed/view';

import ChangeBox from './ChangeBox';
import { LayoutProps } from './layout';
import StoryGrid from './StoryGrid';

// A large quote in the display face, what changed in a card at the bottom right. The sizes
// are the design's own.
const Friendly = ({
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
    quoteEnd={9}
    quote={
      quote && (
        <ThemedText
          as="blockquote"
          textStyle={{
            font: fonts.display,
            size: fluid(32, 4.8, 76, width),
            lineHeight: '1',
            letterSpacing: '-0.045em',
            color: surface.text,
          }}
          style={{ maxWidth: '20ch' }}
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
            size: '16px',
            lineHeight: '24px',
            color: grey(surface, 'small'),
          }}
          style={{ marginTop: quote ? '28px' : undefined }}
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

export default Friendly;
