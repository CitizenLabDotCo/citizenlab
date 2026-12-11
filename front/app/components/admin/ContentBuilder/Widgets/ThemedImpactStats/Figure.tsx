import React from 'react';

import { TextStyle, ThemedText } from '../_themed/ThemedText';

interface Props {
  figure: string;
  textStyle: TextStyle;
}

const Figure = ({ figure, textStyle }: Props) => (
  <ThemedText
    as="span"
    textStyle={textStyle}
    style={{ display: 'block', fontVariantNumeric: 'tabular-nums' }}
  >
    {figure}
  </ThemedText>
);

export default Figure;
