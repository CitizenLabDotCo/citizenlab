import { WidgetTheme } from 'hooks/useWidgetTheme';

import { contrastRatio } from 'utils/colorTones';

import {
  COLOR_SCHEMES,
  DEFAULT_COLOR_SCHEMES,
  getSurface,
  lowestGreyContrast,
  toColorScheme,
} from './colorSchemes';
import { getWidgetPalette } from './palette';

const palette = getWidgetPalette('#0a5159', '#008292', '#333333');
if (!palette) throw new Error('No palette');

const THEMES: WidgetTheme[] = ['friendly', 'calm', 'civic'];

describe('toColorScheme', () => {
  it("falls back to the theme's default for an unset or unknown value", () => {
    expect(toColorScheme(undefined, 'calm')).toBe('light');
    expect(toColorScheme('purple', 'friendly')).toBe('soft');
    expect(toColorScheme('dark', 'civic')).toBe('dark');
  });
});

describe('getSurface', () => {
  // The Branding page measures contrast against these, which needs hex colours.
  it('gives a hex panel and card for every theme and scheme', () => {
    THEMES.forEach((widgetTheme) =>
      COLOR_SCHEMES.forEach((scheme) =>
        (['panel', 'card'] as const).forEach((key) =>
          expect(getSurface(palette, widgetTheme, scheme)[key]).toMatch(
            /^#[0-9a-f]{6}$/
          )
        )
      )
    );
  });

  it("draws each theme's default as the widget did before the setting existed", () => {
    const friendly = getSurface(
      palette,
      'friendly',
      DEFAULT_COLOR_SCHEMES.friendly
    );
    expect(friendly.panel).toBe(palette.primary.soft);
    expect(friendly.card).toBe(palette.primary.pale);
    expect(friendly.figure).toBe(palette.primary.deep);

    const calm = getSurface(palette, 'calm', DEFAULT_COLOR_SCHEMES.calm);
    expect(calm.panel).toBe('#f7f6f3');
    expect(calm.card).toBe('#ffffff');
  });

  it('puts the light label colour on a dark panel', () => {
    THEMES.forEach((widgetTheme) => {
      const surface = getSurface(palette, widgetTheme, 'dark');
      expect(surface.panel).toBe(palette.primary.deep);
      expect(surface.text).toBe(palette.onDeep);
    });
  });
});

describe('lowestGreyContrast', () => {
  // #595959 passes on every Soft tone, but its grey on Friendly's Light cards (Primary Soft)
  // does not.
  const grey = getWidgetPalette('#0a5159', '#008292', '#595959');
  if (!grey) throw new Error('No palette');

  it('finds a grey that fails in one combination only', () => {
    expect(lowestGreyContrast(grey, 'friendly', 'small')).toBeLessThan(4.5);
    const soft = getSurface(grey, 'friendly', 'soft');
    expect(contrastRatio(grey.text, soft.panel)).toBeGreaterThan(4.5);
  });

  it('passes a dark text colour', () => {
    THEMES.forEach((widgetTheme) =>
      expect(lowestGreyContrast(palette, widgetTheme, 'small')).toBeGreaterThan(
        4.5
      )
    );
  });
});
