import { WidgetTheme } from 'hooks/useWidgetTheme';

import {
  getSurface,
  lowestGreyContrast,
} from 'components/admin/ContentBuilder/Widgets/_themed/colorSchemes';
import { WidgetPalette } from 'components/admin/ContentBuilder/Widgets/_themed/palette';

import { contrastRatio } from 'utils/colorTones';

import messages from './messages';
import { Check, MIN_CONTRAST, MIN_LARGE_TEXT_CONTRAST } from './types';

export const TEXT_COLOR_FIELD_ID = 'color-input-color_text';

// The colour pairs the sample blocks use for text and buttons, plus a label on a Primary
// button, which no sample shows, and the text colour on both Soft tones, as a block can sit
// in either colour family. The widgets also draw grey text, the text colour mixed into their
// panel, checked over every Color option.
export const getContrastChecks = (
  widgetPalette: WidgetPalette,
  widgetTheme: WidgetTheme
): Check[] => {
  const { primary, secondary, text, onPrimary } = widgetPalette;
  // The Dark combination, as the City ambitions sample draws it.
  const dark = getSurface(widgetPalette, widgetTheme, 'dark');

  const fixText = {
    fieldId: TEXT_COLOR_FIELD_ID,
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
      ratio: contrastRatio(onPrimary, primary.exact),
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

  return checks;
};

export const isFailing = ({ ratio, minimum = MIN_CONTRAST }: Check) =>
  ratio < minimum;
