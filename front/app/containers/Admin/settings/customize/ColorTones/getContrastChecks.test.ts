import { WidgetTheme } from 'hooks/useWidgetTheme';

import { getWidgetPalette } from 'components/admin/ContentBuilder/Widgets/_themed/palette';

import {
  getContrastChecks,
  isFailing,
  TEXT_COLOR_FIELD_ID,
} from './getContrastChecks';

const THEMES: WidgetTheme[] = ['friendly', 'calm', 'civic'];

// Colours spread over the whole range: six steps of each channel.
const STEPS = ['00', '33', '66', '99', 'cc', 'ff'];
const COLORS = STEPS.flatMap((r) =>
  STEPS.flatMap((g) => STEPS.map((b) => `#${r}${g}${b}`))
);

const failingChecks = (
  primary: string,
  secondary: string,
  text: string,
  widgetTheme: WidgetTheme
) => {
  const palette = getWidgetPalette(primary, secondary, text);
  if (!palette) throw new Error('No palette');
  return getContrastChecks(palette, widgetTheme).filter(isFailing);
};

describe('getContrastChecks', () => {
  // Branding warns under the text colour field only, which is enough as long as this holds.
  it('only fails on checks that the text colour fixes', () => {
    const otherFields = COLORS.flatMap((color) =>
      THEMES.flatMap((widgetTheme) =>
        failingChecks(color, '#cf4040', '#dddddd', widgetTheme)
      )
    ).filter(({ fieldId }) => fieldId !== TEXT_COLOR_FIELD_ID);

    expect(otherFields).toEqual([]);
  });

  // The defaults in back/config/schemas/settings.schema.json.erb.
  it.each(THEMES)('passes with the default colours in %s', (theme) => {
    expect(failingChecks('#143674', '#cf4040', '#143674', theme)).toEqual([]);
  });

  // The warning tells admins to choose a darker colour, so a dark enough one must exist.
  it.each(THEMES)(
    'passes with black text in %s, whatever the brand',
    (theme) => {
      const failing = COLORS.flatMap((color) => [
        ...failingChecks(color, '#cf4040', '#000000', theme),
        ...failingChecks('#0a5159', color, '#000000', theme),
      ]);

      expect(failing).toEqual([]);
    }
  );
});
