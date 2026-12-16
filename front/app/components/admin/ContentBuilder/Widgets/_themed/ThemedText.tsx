import styled, { css } from 'styled-components';

// The Box and Text props have no font family, line height or letter spacing.
export type TextStyle = {
  font: string;
  size: string;
  lineHeight: string;
  color: string;
  weight?: number;
  letterSpacing?: string;
  italic?: boolean;
};

const textStyle = ({ textStyle: style }: { textStyle: TextStyle }) => css`
  margin: 0;
  font-family: ${style.font};
  font-size: ${style.size};
  line-height: ${style.lineHeight};
  font-weight: ${style.weight ?? 400};
  letter-spacing: ${style.letterSpacing ?? 'normal'};
  font-style: ${style.italic ? 'italic' : 'normal'};
  color: ${style.color};
`;

export const ThemedText = styled.p<{ textStyle: TextStyle }>`
  ${textStyle}
`;

// global-styles.ts sets the platform font on every heading with !important, so the
// theme's font needs it too. With a custom font, `inherit` gives the platform's.
export const ThemedTitle = styled.h2<{ textStyle: TextStyle }>`
  ${textStyle}
  font-family: ${({ textStyle: style }) => style.font} !important;
  text-wrap: balance;
`;
