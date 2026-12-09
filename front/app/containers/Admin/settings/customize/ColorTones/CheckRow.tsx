import React from 'react';

import { Box, Icon, Td, Tr, colors } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from './messages';
import { Check, MIN_CONTRAST } from './types';

// Td has no prop for it; the ratio lines up with the check's name, not its help text.
const RatioCell = styled(Td)`
  vertical-align: top;
`;

const LinkButton = styled.button`
  padding: 0;
  border: none;
  background: none;
  color: inherit;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
`;

interface Props {
  check: Check;
}

const CheckRow = ({ check }: Props) => {
  const { formatNumber } = useIntl();
  const fails = check.ratio < MIN_CONTRAST;

  // Focusing a colour field opens its picker.
  const goToField = () => {
    const field = document.getElementById(check.fieldId);
    field?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    field?.focus({ preventScroll: true });
  };

  const ratio = (
    <FormattedMessage
      {...messages.ratio}
      values={{
        ratio: formatNumber(check.ratio, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }),
      }}
    />
  );

  return (
    <Tr>
      <Td py="8px" color={colors.textSecondary}>
        <FormattedMessage {...check.name} />
        {fails && (
          <Box mt="4px">
            <FormattedMessage
              {...messages.belowMinimum}
              values={{ minimum: MIN_CONTRAST }}
            />{' '}
            <LinkButton type="button" onClick={goToField}>
              <FormattedMessage {...check.fixLabel} />
            </LinkButton>
          </Box>
        )}
      </Td>
      <RatioCell py="8px">
        <Box
          display="flex"
          justifyContent="flex-end"
          alignItems="center"
          gap="8px"
          color={fails ? colors.error : colors.textSecondary}
        >
          {fails && <Icon name="alert-circle" fill={colors.error} />}
          {ratio}
        </Box>
      </RatioCell>
    </Tr>
  );
};

export default CheckRow;
