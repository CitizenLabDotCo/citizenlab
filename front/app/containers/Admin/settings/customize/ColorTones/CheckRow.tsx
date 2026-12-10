import React from 'react';

import {
  Box,
  Button,
  Icon,
  Td,
  Th,
  Tr,
  colors,
} from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from './messages';
import { Check, MIN_CONTRAST } from './types';

// Td has no prop for it; the ratio lines up with the check's name, not its help text.
const RatioCell = styled(Td)`
  vertical-align: top;
`;

// A row header that looks like the other cells. The table draws row lines under td cells
// only, so this one draws its own.
const NameCell = styled(Th)`
  text-align: start;
  font-weight: normal;
  border-bottom: 1px solid ${colors.grey200};

  tr:last-child > & {
    border-bottom: none;
  }
`;

interface Props {
  check: Check;
}

const CheckRow = ({ check }: Props) => {
  const { formatNumber } = useIntl();
  const minimum = check.minimum ?? MIN_CONTRAST;
  const fails = check.ratio < minimum;

  // Focusing a colour field opens its picker.
  const goToField = () => {
    const field = document.getElementById(check.fieldId);
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    field?.scrollIntoView({
      block: 'center',
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
    field?.focus({ preventScroll: true });
  };

  const ratio = (
    <FormattedMessage
      {...messages.ratio}
      values={{
        // Rounded down, so a ratio just under the minimum does not read as the minimum.
        ratio: formatNumber(Math.floor(check.ratio * 10) / 10, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }),
      }}
    />
  );

  return (
    <Tr>
      <NameCell scope="row" py="8px" color={colors.textSecondary}>
        <FormattedMessage {...check.name} />
        {fails && (
          <Box
            mt="4px"
            display="flex"
            flexWrap="wrap"
            alignItems="baseline"
            gap="4px"
          >
            <FormattedMessage
              {...messages.belowMinimum2}
              values={{ minimum }}
            />
            <Button
              buttonStyle="text"
              type="button"
              padding="0px"
              fontSize="inherit"
              textDecoration="underline"
              textDecorationHover="underline"
              onClick={goToField}
            >
              <FormattedMessage {...check.fixLabel} />
            </Button>
          </Box>
        )}
      </NameCell>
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
