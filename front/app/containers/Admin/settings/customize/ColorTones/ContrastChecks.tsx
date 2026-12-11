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

import {
  getSurface,
  lowestGreyContrast,
} from 'components/admin/ContentBuilder/Widgets/_themed/colorSchemes';
import { WidgetPalette } from 'components/admin/ContentBuilder/Widgets/_themed/palette';

import { ScreenReaderOnly } from 'utils/a11y';
import { FormattedMessage, useIntl } from 'utils/cl-intl';
import { contrastRatio } from 'utils/colorTones';

import CheckRow from './CheckRow';
import messages from './messages';
import { Check, MIN_CONTRAST, MIN_LARGE_TEXT_CONTRAST, Palette } from './types';

interface Props {
  palette: Palette;
  widgetPalette: WidgetPalette;
  widgetTheme: WidgetTheme;
}

// The colour pairs the sample blocks use for text and buttons, plus a label on a Primary
// button, which no sample shows, and the text colour on both Soft tones, as a block can sit
// in either colour family. The widgets also draw grey text, the text colour mixed into their
// panel, checked over every Color option.
const ContrastChecks = ({ palette, widgetPalette, widgetTheme }: Props) => {
  const { formatMessage } = useIntl();
  const { primary, secondary, text } = palette;
  // The Dark combination, as the City ambitions sample draws it.
  const dark = getSurface(widgetPalette, widgetTheme, 'dark');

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
      name: messages.textOnDeepWidget,
      // On the panel and on its cards.
      ratio: Math.min(
        contrastRatio(dark.text, dark.panel),
        contrastRatio(dark.text, dark.card)
      ),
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
      name: messages.buttonOnDeepWidget,
      ratio: contrastRatio(dark.button.label, dark.button.background),
      ...fixPrimary,
    },
  ];
  checks.push({
    name: messages.greyText,
    ratio: lowestGreyContrast(widgetPalette, widgetTheme, 'small'),
    ...fixText,
  });
  // Only Calm greys the opening words of a heading.
  if (widgetTheme === 'calm') {
    checks.push({
      name: messages.calmGreyHeading2,
      ratio: lowestGreyContrast(widgetPalette, widgetTheme, 'heading'),
      minimum: MIN_LARGE_TEXT_CONTRAST,
      ...fixText,
    });
  }
  const failing = checks.filter(
    ({ ratio, minimum = MIN_CONTRAST }) => ratio < minimum
  ).length;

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
