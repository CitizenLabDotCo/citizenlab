import React from 'react';

import { ThemedText, TextStyle } from '../_themed/ThemedText';

type Props = {
  progress: number;
  textStyle: TextStyle;
  // The percent sign, smaller than the number.
  signSize: string;
  signColor?: string;
  marginTop?: string;
};

// A commitment's progress as text, such as "48%".
const Percentage = ({
  progress,
  textStyle,
  signSize,
  signColor,
  marginTop,
}: Props) => (
  <ThemedText
    textStyle={textStyle}
    style={{ fontVariantNumeric: 'tabular-nums', marginTop }}
  >
    {progress}
    <span
      style={{
        fontSize: signSize,
        letterSpacing: 0,
        marginInlineStart: '0.06em',
        color: signColor,
      }}
    >
      %
    </span>
  </ThemedText>
);

export default Percentage;
