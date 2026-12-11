import React from 'react';

import { ThemedText } from './ThemedText';
import { grey, ViewBase } from './view';

type Props = Pick<ViewBase, 'surface' | 'fonts'> & {
  children: string;
  marginTop: string;
};

// The short paragraph under a themed widget's heading.
const Intro = ({ surface, fonts, children, marginTop }: Props) => (
  <ThemedText
    textStyle={{
      font: fonts.reading,
      size: '20px',
      lineHeight: '28px',
      color: grey(surface, 'body'),
    }}
    style={{ maxWidth: '40ch', marginTop }}
  >
    {children}
  </ThemedText>
);

export default Intro;
