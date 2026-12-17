import React from 'react';

import {
  Box,
  CollapsibleContainer,
  Icon,
  Table,
  Tbody,
  Text,
  colors,
} from '@citizenlab/cl2-component-library';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { WidgetPalette } from 'components/admin/ContentBuilder/Widgets/_themed/palette';

import { ScreenReaderOnly } from 'utils/a11y';
import { FormattedMessage, useIntl } from 'utils/cl-intl';

import CheckRow from './CheckRow';
import { getContrastChecks, isFailing } from './getContrastChecks';
import messages from './messages';

interface Props {
  widgetPalette: WidgetPalette;
  widgetTheme: WidgetTheme;
}

const ContrastChecks = ({ widgetPalette, widgetTheme }: Props) => {
  const { formatMessage } = useIntl();
  const checks = getContrastChecks(widgetPalette, widgetTheme);
  const failing = checks.filter(isFailing).length;

  return (
    <CollapsibleContainer
      title={
        <Box as="span" display="inline-flex" alignItems="center" gap="12px">
          {formatMessage(messages.contrastChecks)}
          {/* Spoken between the two parts, which only a gap separates on screen. */}
          {failing > 0 && <ScreenReaderOnly>: </ScreenReaderOnly>}
          {failing > 0 && (
            <Box as="span" display="inline-flex" alignItems="center" gap="8px">
              <Icon name="alert-circle" fill={colors.error} />
              <Text as="span" m="0px" color="error" fontWeight="normal">
                <FormattedMessage
                  {...messages.checksBelowMinimum3}
                  values={{ count: failing }}
                />
              </Text>
            </Box>
          )}
        </Box>
      }
      titleAs="h4"
      titleVariant="h5"
      titlePadding="12px 4px"
      titleColor={colors.primary}
      maxWidth="540px"
      mt="24px"
    >
      <Table innerBorders={{ bodyRows: true }}>
        <Tbody>
          {checks.map((check) => (
            <CheckRow key={check.name.id} check={check} />
          ))}
        </Tbody>
      </Table>
    </CollapsibleContainer>
  );
};

export default ContrastChecks;
