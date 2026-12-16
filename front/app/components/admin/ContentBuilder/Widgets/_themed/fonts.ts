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

// Open-licensed fonts the designer chose in place of the design's own, which are licensed
// against use on a platform like ours. Loaded in assets/fonts/themed.
const HANKEN_GROTESK = `'Themed Hanken Grotesk', ${SANS}`;
const DM_SANS = `'Themed DM Sans', ${SANS}`;
const INTER = `'Themed Inter', ${SANS}`;

const THEME_FONTS: Record<WidgetTheme, ThemeFonts> = {
  friendly: {
    display: HANKEN_GROTESK,
    text: HANKEN_GROTESK,
    reading: HANKEN_GROTESK,
  },
  calm: {
    display: DM_SANS,
    text: DM_SANS,
    reading: `'Themed Literata', ${SERIF}`,
  },
  civic: {
    // Only at heading sizes. The variable font matches its optical size to the font size, and
    // from 60px up draws its Display cut.
    display: `'Themed Source Serif 4', ${SERIF}`,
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
