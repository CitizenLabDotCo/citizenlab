import { colors } from '@citizenlab/cl2-component-library';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { contrastRatio } from 'utils/colorTones';

import { mix, WidgetPalette } from './palette';

// The four colour combinations an admin picks per themed widget, all worked out from the
// Branding colours. Unset, a widget takes its theme's default, so a theme change moves it.
export type ColorScheme = 'light' | 'soft' | 'dark' | 'accent';

export const COLOR_SCHEMES: ColorScheme[] = ['light', 'soft', 'dark', 'accent'];

export const DEFAULT_COLOR_SCHEMES: Record<WidgetTheme, ColorScheme> = {
  friendly: 'soft',
  calm: 'light',
  civic: 'soft',
};

const isColorScheme = (value: unknown): value is ColorScheme =>
  typeof value === 'string' && COLOR_SCHEMES.some((scheme) => scheme === value);

export const toColorScheme = (value: unknown, widgetTheme: WidgetTheme) =>
  isColorScheme(value) ? value : DEFAULT_COLOR_SCHEMES[widgetTheme];

// Calm's near-white neutral, the design's `--n1`, whatever the Branding colours. Its light
// panel uses it.
const CALM_NEUTRAL = '#f7f6f3';

// Greys are the text colour mixed into the panel, as shares of the text colour.
type GreyShares = {
  // The eyebrow's text.
  eyebrow: number;
  // Reading text under a heading or a title: descriptions, answers, responses.
  body: number;
  // Sub-lines and the footnote.
  small: number;
  // The heading's opening words, when it has a highlighted ending.
  heading: number;
  // Hairlines.
  line: number;
};

export type Surface = {
  // panel, card and text are hex colours, so the Branding page can check contrast against them.
  panel: string;
  card: string;
  text: string;
  figure: string;
  // Calm's dot and Civic's square before the eyebrow.
  mark: string;
  // The icon on a mark, such as the tick on Friendly's and Civic's tiles.
  markText: string;
  // Friendly's marker behind the highlighted ending.
  highlightFill: string;
  highlightText: string;
  // Large numbers other than Impact stats' figures: percentages, step numbers.
  number: string;
  // A small accent drawn on the panel or a card: a progress bar's fill, Calm's dot.
  accent: string;
  button: { background: string; label: string; hover: string };
  greys: GreyShares;
};

// The design's values (builder-page-types, 10 Dec): Friendly and Civic share one set, Calm has
// its own panels and greys.
export const getSurface = (
  palette: WidgetPalette,
  widgetTheme: WidgetTheme,
  scheme: ColorScheme
): Surface => {
  const { primary, secondary, text, onDeep } = palette;
  const dark = scheme === 'dark';
  const fg = dark ? onDeep : text;
  const accentCard = mix(secondary.soft, 40, colors.white);
  const markText = dark ? primary.deep : onDeep;
  const buttonBackground = dark ? primary.pale : primary.exact;
  const button = {
    background: buttonBackground,
    label: dark ? primary.deep : palette.onPrimary,
    hover: mix(
      buttonBackground,
      dark ? 88 : widgetTheme === 'calm' ? 84 : 82,
      colors.black
    ),
  };

  if (widgetTheme === 'calm') {
    const calm: Record<
      ColorScheme,
      Pick<Surface, 'panel' | 'card' | 'mark' | 'greys'>
    > = {
      light: {
        panel: CALM_NEUTRAL,
        card: colors.white,
        mark: palette.accentOnLight,
        greys: { eyebrow: 80, body: 80, small: 70, heading: 52, line: 12 },
      },
      soft: {
        panel: primary.soft,
        card: primary.pale,
        mark: palette.accentOnLight,
        greys: { eyebrow: 86, body: 86, small: 78, heading: 62, line: 16 },
      },
      dark: {
        panel: primary.deep,
        card: mix(primary.deep, 90, onDeep),
        mark: palette.accentOnDark,
        greys: { eyebrow: 86, body: 86, small: 76, heading: 60, line: 16 },
      },
      accent: {
        panel: secondary.soft,
        card: accentCard,
        mark: text,
        greys: { eyebrow: 86, body: 86, small: 78, heading: 62, line: 16 },
      },
    };
    return {
      ...calm[scheme],
      text: fg,
      figure: fg,
      markText,
      highlightFill: 'transparent',
      highlightText: fg,
      number: fg,
      accent: calm[scheme].mark,
      button,
    };
  }

  const shared: Record<ColorScheme, Pick<Surface, 'panel' | 'card'>> = {
    light: { panel: colors.white, card: primary.soft },
    soft: { panel: primary.soft, card: primary.pale },
    dark: { panel: primary.deep, card: mix(primary.deep, 88, onDeep) },
    accent: { panel: secondary.soft, card: accentCard },
  };
  const { panel, card } = shared[scheme];
  return {
    panel,
    card,
    text: fg,
    // On Dark, Friendly's figures take the marker colour, as the design page draws them.
    figure: dark
      ? widgetTheme === 'friendly'
        ? palette.accentFill
        : onDeep
      : primary.deep,
    mark: dark ? primary.pale : primary.deep,
    markText,
    // On the Secondary family the marker is the card colour, as Secondary is the panel.
    highlightFill: scheme === 'accent' ? card : palette.accentFill,
    highlightText: dark ? primary.deep : text,
    number: dark ? fg : primary.deep,
    accent: dark
      ? palette.accentOnDark
      : scheme === 'accent'
      ? text
      : palette.accentOnLight,
    button,
    greys: dark
      ? { eyebrow: 100, body: 88, small: 72, heading: 100, line: 24 }
      : { eyebrow: 100, body: 88, small: 80, heading: 100, line: 22 },
  };
};

// Civic divides its figures with hairlines; the other themes put them on cards.
const HAS_CARDS: Record<WidgetTheme, boolean> = {
  friendly: true,
  calm: true,
  civic: false,
};

// The lowest contrast of a grey over every combination, as the admin can pick any of them:
// against the panel, and against the cards where the theme has them.
export const lowestGreyContrast = (
  palette: WidgetPalette,
  widgetTheme: WidgetTheme,
  grey: 'small' | 'heading'
) =>
  Math.min(
    ...COLOR_SCHEMES.flatMap((scheme) => {
      const { panel, card, text, greys } = getSurface(
        palette,
        widgetTheme,
        scheme
      );
      const color = mix(text, greys[grey], panel);
      // Headings sit on the panel only.
      const backgrounds =
        grey === 'small' && HAS_CARDS[widgetTheme] ? [panel, card] : [panel];
      return backgrounds.map((background) => contrastRatio(color, background));
    })
  );
