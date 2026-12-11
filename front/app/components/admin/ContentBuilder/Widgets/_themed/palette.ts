import { useTheme } from 'styled-components';

import {
  accentFill,
  accentOnDark,
  accentOnLight,
  generateTones,
  mixInOklab,
  pickLabelColor,
  Tones,
} from 'utils/colorTones';

// The colours a themed widget draws with, from the three Branding colours. Panels and
// cards use Primary tones, except in the Accent combination; otherwise Secondary is only an
// accent.
export type WidgetPalette = {
  primary: Tones;
  secondary: Tones;
  text: string;
  accentOnLight: string;
  accentFill: string;
  // Text, and a mark, on a Primary Deep panel.
  onDeep: string;
  // A button's label on the Primary colour.
  onPrimary: string;
  accentOnDark: string;
};

// Null when a colour is a value the tones cannot be worked out from, such as `transparent`.
export const getWidgetPalette = (
  primaryColor: string,
  secondaryColor: string,
  textColor: string
): WidgetPalette | null => {
  const primary = generateTones(primaryColor);
  const secondary = generateTones(secondaryColor);
  const text = generateTones(textColor)?.exact;
  if (!primary || !secondary || !text) return null;

  return {
    primary,
    secondary,
    text,
    accentOnLight: accentOnLight(primary, secondary),
    accentFill: accentFill(primary, secondary, text),
    onDeep: pickLabelColor(primary.deep, primary.exact),
    onPrimary: pickLabelColor(primary.exact, primary.exact),
    accentOnDark: accentOnDark(primary, secondary),
  };
};

// The platform's saved colours. The Branding page passes the edited ones instead.
export const useWidgetPalette = () => {
  const theme = useTheme();
  return getWidgetPalette(
    theme.colors.tenantPrimary,
    theme.colors.tenantSecondary,
    theme.colors.tenantText
  );
};

// The design's greys and hairlines are the text colour mixed into the background behind it.
// Worked out as hex rather than drawn with CSS color-mix(), which older browsers drop, and
// so the Branding page measures the colour the widget draws. The tones are always valid
// hex, so the fallback is never used.
export const mix = (color: string, share: number, background: string) =>
  mixInOklab(color, share, background) ?? color;
