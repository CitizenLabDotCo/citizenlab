import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

const SERIF = "Georgia, 'Iowan Old Style', 'Times New Roman', serif";

// Letter-spacing also follows the last asterisk, so the same amount on the left keeps the
// row centred.
const Asterisks = styled.span<{ fontFamily: string }>`
  font-family: ${({ fontFamily }) => fontFamily};
  font-size: 20px;
  letter-spacing: 0.7em;
  padding-left: 0.7em;
  color: ${({ theme }) => theme.colors.tenantPrimary};
`;

const Editorial = ({ withPadding }: { withPadding: boolean }) => {
  const { data: appConfiguration } = useAppConfiguration();
  // The style's serif gives way to a platform's own font.
  const hasCustomFont =
    !!appConfiguration?.data.attributes.style?.customFontName;

  return (
    <Box
      data-cy="e2e-library-divider-editorial"
      display="flex"
      justifyContent="center"
      py={withPadding ? '36px' : undefined}
      aria-hidden
    >
      <Asterisks fontFamily={hasCustomFont ? 'inherit' : SERIF}>
        *&nbsp;*&nbsp;*
      </Asterisks>
    </Box>
  );
};

export default Editorial;
