import React, { ReactNode } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import Header from '../_themed/Header';
import Panel from '../_themed/Panel';
import { sizeOf } from '../_themed/size';
import { ViewBase } from '../_themed/view';

type Props = ViewBase & {
  eyebrow?: string;
  quote: ReactNode;
  who: ReactNode;
  box: ReactNode;
  // Where the quote ends on the twelve columns of a wide widget; the box takes the last four.
  quoteEnd: number;
};

// The quote and who said it on the left, what changed at the bottom right; stacked when
// narrow. Each theme draws its own quote and passes it in.
const StoryGrid = ({
  widgetTheme,
  surface,
  fonts,
  width,
  eyebrow,
  quote,
  who,
  box,
  quoteEnd,
}: Props) => {
  const desktop = sizeOf(width) === 'desktop';
  const header = (
    <Header
      widgetTheme={widgetTheme}
      surface={surface}
      fonts={fonts}
      width={width}
      eyebrow={eyebrow}
    />
  );

  if (!desktop) {
    return (
      <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
        {header}
        <Box>
          {quote}
          {who}
          {box && <Box mt={quote || who ? '32px' : '0'}>{box}</Box>}
        </Box>
      </Panel>
    );
  }

  return (
    <Panel widgetTheme={widgetTheme} surface={surface} width={width}>
      {header}
      <Box
        // Header sets a wide Civic eyebrow beside the heading, with no space under it.
        mt={eyebrow && widgetTheme === 'civic' ? '24px' : '0'}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
          columnGap: '24px',
        }}
      >
        <Box style={{ gridColumn: `1 / ${quoteEnd}`, gridRow: 1 }}>{quote}</Box>
        <Box style={{ gridColumn: `1 / ${quoteEnd}`, gridRow: 2 }}>{who}</Box>
        {box && (
          <Box
            style={{ gridColumn: '9 / -1', gridRow: '1 / 3' }}
            alignSelf="flex-end"
          >
            {box}
          </Box>
        )}
      </Box>
    </Panel>
  );
};

export default StoryGrid;
