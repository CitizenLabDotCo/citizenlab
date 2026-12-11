import React from 'react';

import { ThemedText } from './ThemedText';
import { grey, ViewBase } from './view';

type Props = Pick<ViewBase, 'widgetTheme' | 'surface' | 'fonts'> & {
  children: string;
};

// The small line under a themed widget's items, such as where its figures come from.
const Footnote = ({ widgetTheme, surface, fonts, children }: Props) => (
  <ThemedText
    textStyle={{
      font: fonts.text,
      size: '14px',
      lineHeight: '20px',
      color: grey(surface, 'small'),
    }}
    style={{
      marginTop: { friendly: '40px', calm: '24px', civic: '56px' }[widgetTheme],
    }}
  >
    {children}
  </ThemedText>
);

export default Footnote;
