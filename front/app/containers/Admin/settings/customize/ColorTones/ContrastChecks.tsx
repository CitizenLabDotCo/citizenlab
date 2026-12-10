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
  CALM_GREY_SHARE,
  CALM_HEADING_GREY_SHARE,
  CALM_PANEL,
} from 'components/admin/ContentBuilder/Widgets/ThemedImpactStats/calmColors';

import { ScreenReaderOnly } from 'utils/a11y';
import { FormattedMessage, useIntl } from 'utils/cl-intl';
import { contrastRatio, mixInOklab } from 'utils/colorTones';

import CheckRow from './CheckRow';
import messages from './messages';
import { Check, MIN_CONTRAST, MIN_LARGE_TEXT_CONTRAST, Palette } from './types';

interface Props {
  palette: Palette;
  widgetTheme: WidgetTheme;
}

// The colour pairs the sample blocks use for text and buttons, and the text colour on
// both Soft tones, as a block can sit in either colour family. Calm also draws grey text,
// the text colour mixed into its panel, and only Calm is checked for it.
const ContrastChecks = ({ palette, widgetTheme }: Props) => {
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
      name: messages.textOnDeepWidget,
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
      name: messages.buttonOnDeepWidget,
      ratio: contrastRatio(primary.deep, primary.pale),
      ...fixPrimary,
    },
  ];
  const calmGrey = (share: number) =>
    contrastRatio(mixInOklab(text, share, CALM_PANEL) ?? text, CALM_PANEL);
  if (widgetTheme === 'calm') {
    checks.push(
      {
        name: messages.calmGreyText,
        ratio: calmGrey(CALM_GREY_SHARE),
        ...fixText,
      },
      {
        name: messages.calmGreyHeading,
        ratio: calmGrey(CALM_HEADING_GREY_SHARE),
        minimum: MIN_LARGE_TEXT_CONTRAST,
        ...fixText,
      }
    );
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
