import { getWidgetPalette } from 'components/admin/ContentBuilder/Widgets/_themed/palette';

import { BrandingColors } from '../types';

// Null when a colour is missing or a value the tones cannot be worked out from, such as
// `transparent`.
const getEditedPalette = ({
  color_main,
  color_secondary,
  color_text,
}: BrandingColors) =>
  color_main && color_secondary && color_text
    ? getWidgetPalette(color_main, color_secondary, color_text)
    : null;

export default getEditedPalette;
