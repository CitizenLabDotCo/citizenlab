import styled from 'styled-components';

// The Box props have no font family, line height or letter spacing.

export const Heading = styled.div<{ font: string }>`
  margin: 0 0 20px;
  max-width: 26ch;
  font-family: ${({ font }) => font};
  font-size: 24px;
  line-height: 28px;
  letter-spacing: -0.02em;
`;

export const Figure = styled.span<{ font: string }>`
  font-family: ${({ font }) => font};
  font-size: 32px;
  line-height: 32px;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
`;

export const Small = styled.span<{ font: string }>`
  font-family: ${({ font }) => font};
  font-size: 13px;
  line-height: 16px;
`;

// Labels use the platform's font in every theme.
export const ButtonText = styled.span`
  font-size: 13px;
  line-height: 16px;
  font-weight: 500;
`;
