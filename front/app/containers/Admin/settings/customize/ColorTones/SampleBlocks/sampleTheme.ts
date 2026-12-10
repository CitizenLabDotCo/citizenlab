import { WidgetTheme } from 'hooks/useWidgetTheme';

import { getThemeFonts } from 'components/admin/ContentBuilder/Widgets/_themed/fonts';

export type SampleTheme = {
  blockRadius: string;
  cardRadius: string;
  buttonRadius: string;
  headingFont: string;
  bodyFont: string;
};

type SampleShape = Omit<SampleTheme, 'headingFont' | 'bodyFont'>;

// The sizes are the design's own, so they do not come from stylingConsts.
const SAMPLE_SHAPES: Record<WidgetTheme, SampleShape> = {
  friendly: {
    blockRadius: '20px',
    cardRadius: '12px',
    buttonRadius: '999px',
  },
  calm: {
    blockRadius: '24px',
    cardRadius: '16px',
    buttonRadius: '12px',
  },
  civic: {
    blockRadius: '12px',
    cardRadius: '8px',
    buttonRadius: '8px',
  },
};

export const getSampleTheme = (
  widgetTheme: WidgetTheme,
  hasCustomFont: boolean
): SampleTheme => {
  const fonts = getThemeFonts(widgetTheme, hasCustomFont);

  return {
    ...SAMPLE_SHAPES[widgetTheme],
    headingFont: fonts.display,
    bodyFont: fonts.text,
  };
};
