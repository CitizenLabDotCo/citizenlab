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

import { ScreenReaderOnly } from 'utils/a11y';
import { FormattedMessage, useIntl } from 'utils/cl-intl';
import { contrastRatio } from 'utils/colorTones';

import CheckRow from './CheckRow';
import messages from './messages';
import { Check, MIN_CONTRAST, Palette } from './types';

interface Props {
  palette: Palette;
}

// The colour pairs the sample blocks use for text and buttons, and the text colour on
// both Soft tones, as a block can sit in either colour family.
const ContrastChecks = ({ palette }: Props) => {
  const { formatMessage } = useIntl();
  const { primary, secondary, text } = palette;

  const fixText = {
    fieldId: 'color-input-color_text',
    fixLabel: messages.changeTextColor,
  };
  const fixPrimary = {
    fieldId: 'color-input-color_main',
    fixLabel: messages.changePrimaryColor,
  };
  const checks: Check[] = [
    {
      name: messages.textOnSoft,
      ratio: Math.min(
        contrastRatio(text, primary.soft),
        contrastRatio(text, secondary.soft)
      ),
      ...fixText,
    },
    {
      name: messages.generatedTextOnDeep,
      ratio: contrastRatio(palette.deepLabel, primary.deep),
      ...fixPrimary,
    },
    {
      name: messages.figuresOnCards,
      ratio: contrastRatio(primary.deep, primary.soft),
      ...fixPrimary,
    },
    {
      name: messages.buttonLabelOnPrimary,
      ratio: contrastRatio(palette.primaryLabel, primary.exact),
      ...fixPrimary,
    },
    {
      name: messages.buttonInDeepBlock,
      ratio: contrastRatio(primary.deep, primary.pale),
      ...fixPrimary,
    },
  ];
  const failing = checks.filter(({ ratio }) => ratio < MIN_CONTRAST).length;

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
                  {...messages.checksBelowMinimum2}
                  values={{ count: failing, minimum: MIN_CONTRAST }}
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
