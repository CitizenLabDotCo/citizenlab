import React from 'react';

import { Text } from '@citizenlab/cl2-component-library';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useHasCustomFont from 'hooks/useHasCustomFont';
import { WidgetTheme } from 'hooks/useWidgetTheme';

import { getWidgetPalette } from 'components/admin/ContentBuilder/Widgets/_themed/palette';
import { SectionField, SubSectionTitle } from 'components/admin/Section';

import { FormattedMessage } from 'utils/cl-intl';
import { generateTones, pickLabelColor } from 'utils/colorTones';

import { BrandingColors } from '../types';

import ContrastChecks from './ContrastChecks';
import messages from './messages';
import SampleBlocks from './SampleBlocks';
import ToneTable from './ToneTable';
import { Palette } from './types';

interface Props {
  colors: BrandingColors;
  widgetTheme: WidgetTheme;
}

// Worked out from the colours as edited, so a change shows before it is saved.
const ColorTones = ({ colors, widgetTheme }: Props) => {
  const themedWidgetsEnabled = useFeatureFlag({ name: 'themed_widgets' });
  const hasCustomFont = useHasCustomFont();

  const primary = generateTones(colors.color_main);
  const secondary = generateTones(colors.color_secondary);
  const text = generateTones(colors.color_text)?.exact;
  // A colour can be a value the tones cannot be worked out from, such as `transparent`.
  if (!themedWidgetsEnabled || !primary || !secondary || !text) return null;
  const widgetPalette = getWidgetPalette(primary.exact, secondary.exact, text);
  if (!widgetPalette) return null;

  const palette: Palette = {
    primary,
    secondary,
    text,
    primaryLabel: pickLabelColor(primary.exact, primary.exact),
    deepLabel: pickLabelColor(primary.deep, primary.exact),
  };

  return (
    <SectionField data-cy="e2e-color-tones">
      <SubSectionTitle>
        <FormattedMessage {...messages.title2} />
      </SubSectionTitle>
      <Text mt="0px" mb="0px" color="textSecondary">
        <FormattedMessage {...messages.description2} />
      </Text>
      <ToneTable primary={primary} secondary={secondary} />
      <SampleBlocks
        palette={palette}
        widgetPalette={widgetPalette}
        widgetTheme={widgetTheme}
        hasCustomFont={hasCustomFont}
      />
      <Text mt="8px" mb="0px" color="textSecondary">
        <FormattedMessage {...messages.samplesCaption2} />
      </Text>
      <ContrastChecks
        palette={palette}
        widgetPalette={widgetPalette}
        widgetTheme={widgetTheme}
      />
    </SectionField>
  );
};

export default ColorTones;
