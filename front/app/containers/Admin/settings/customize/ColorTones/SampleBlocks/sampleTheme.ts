import { WidgetTheme } from 'hooks/useWidgetTheme';

// No web fonts yet: each theme's serif is the system one, and the platform's font is the
// sans. A platform with its own font uses it everywhere.
const SERIF = "Georgia, 'Iowan Old Style', 'Times New Roman', serif";
const PLATFORM_FONT = 'inherit';

export type SampleTheme = {
  blockRadius: string;
  cardRadius: string;
  buttonRadius: string;
  headingFont: string;
  bodyFont: string;
};

// The sizes are the design's own, so they do not come from stylingConsts.
const SAMPLE_THEMES: Record<WidgetTheme, SampleTheme> = {
  friendly: {
    blockRadius: '20px',
    cardRadius: '12px',
    buttonRadius: '999px',
    headingFont: PLATFORM_FONT,
    bodyFont: PLATFORM_FONT,
  },
  calm: {
    blockRadius: '24px',
    cardRadius: '16px',
    buttonRadius: '12px',
    headingFont: PLATFORM_FONT,
    bodyFont: SERIF,
  },
  civic: {
    blockRadius: '12px',
    cardRadius: '8px',
    buttonRadius: '8px',
    headingFont: SERIF,
    bodyFont: PLATFORM_FONT,
  },
};

export const getSampleTheme = (
  widgetTheme: WidgetTheme,
  hasCustomFont: boolean
): SampleTheme => {
  const sampleTheme = SAMPLE_THEMES[widgetTheme];
  if (!hasCustomFont) return sampleTheme;

  return {
    ...sampleTheme,
    headingFont: PLATFORM_FONT,
    bodyFont: PLATFORM_FONT,
  };
};
