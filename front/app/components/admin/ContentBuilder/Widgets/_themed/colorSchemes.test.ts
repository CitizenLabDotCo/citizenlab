import { WidgetTheme } from 'hooks/useWidgetTheme';

import {
  COLOR_SCHEMES,
  DEFAULT_COLOR_SCHEMES,
  getSurface,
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
  // The Branding page checks contrast against the panel, which needs a hex colour.
  it('gives a hex panel for every theme and scheme', () => {
    THEMES.forEach((widgetTheme) =>
      COLOR_SCHEMES.forEach((scheme) =>
        expect(getSurface(palette, widgetTheme, scheme).panel).toMatch(
          /^#[0-9a-f]{6}$/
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
