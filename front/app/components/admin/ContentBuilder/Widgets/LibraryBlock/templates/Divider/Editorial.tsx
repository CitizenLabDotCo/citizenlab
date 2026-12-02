import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

const SERIF = "Georgia, 'Iowan Old Style', 'Times New Roman', serif";

// Letter-spacing also follows the last asterisk, so the same amount on the left keeps the
// row centred.
const Asterisks = styled.span`
  font-size: 20px;
  letter-spacing: 0.7em;
  padding-left: 0.7em;
  color: ${({ theme }) => theme.colors.tenantPrimary};
`;

const SerifAsterisks = styled(Asterisks)`
  font-family: ${SERIF};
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
      {hasCustomFont ? (
        <Asterisks>*&nbsp;*&nbsp;*</Asterisks>
      ) : (
        <SerifAsterisks>*&nbsp;*&nbsp;*</SerifAsterisks>
      )}
    </Box>
  );
};

export default Editorial;
