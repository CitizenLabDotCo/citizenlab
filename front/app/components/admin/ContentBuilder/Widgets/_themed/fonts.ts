import { WidgetTheme } from 'hooks/useWidgetTheme';

export type ThemeFonts = {
  // Headings and figures.
  display: string;
  // Eyebrows, labels and footnotes.
  text: string;
  // A short line of reading text, such as a stat's sub-line.
  reading: string;
};

const SANS = 'system-ui, sans-serif';
const SERIF = "Georgia, 'Times New Roman', serif";

// Open-licensed look-alikes of the design's fonts, which are licensed against use on a
// platform like ours. Loaded in assets/fonts/themed.
const FIGTREE = `'Themed Figtree', ${SANS}`;
const MANROPE = `'Themed Manrope', ${SANS}`;
const INTER = `'Themed Inter', ${SANS}`;

const THEME_FONTS: Record<WidgetTheme, ThemeFonts> = {
  friendly: { display: FIGTREE, text: FIGTREE, reading: FIGTREE },
  calm: {
    display: MANROPE,
    text: MANROPE,
    reading: `'Themed Newsreader', ${SERIF}`,
  },
  civic: {
    display: `'Themed Literata', ${SERIF}`,
    text: INTER,
    reading: INTER,
  },
};

const PLATFORM_FONT = 'inherit';

// A platform with its own font uses it for everything.
export const getThemeFonts = (
  widgetTheme: WidgetTheme,
  hasCustomFont: boolean
): ThemeFonts =>
  hasCustomFont
    ? { display: PLATFORM_FONT, text: PLATFORM_FONT, reading: PLATFORM_FONT }
    : THEME_FONTS[widgetTheme];
