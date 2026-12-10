import React from 'react';

import styled from 'styled-components';

import { TextStyle, ThemedText } from '../_themed/ThemedText';

const Suffix = styled.span<{ scale: number; color?: string }>`
  margin-left: 0.06em;
  font-size: ${({ scale }) => scale}em;
  letter-spacing: 0;
  ${({ color }) => color && `color: ${color};`}
`;

interface Props {
  figure: string;
  suffix?: string;
  textStyle: TextStyle;
  // The suffix's size against the number's.
  suffixScale: number;
  suffixColor?: string;
}

const Figure = ({
  figure,
  suffix,
  textStyle,
  suffixScale,
  suffixColor,
}: Props) => (
  <ThemedText
    as="span"
    textStyle={textStyle}
    style={{ display: 'block', fontVariantNumeric: 'tabular-nums' }}
  >
    {figure}
    {suffix && (
      <Suffix scale={suffixScale} color={suffixColor}>
        {suffix}
      </Suffix>
    )}
  </ThemedText>
);

export default Figure;
