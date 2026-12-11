import { useEditor } from '@craftjs/core';

import useHasCustomFont from 'hooks/useHasCustomFont';
import useLocalize from 'hooks/useLocalize';
import useWidgetTheme from 'hooks/useWidgetTheme';

import { getThemeFonts } from './fonts';
import { useWidgetPalette } from './palette';
import { optionalMultiloc } from './props';

// What every themed widget reads before it draws: the platform's theme, colours and fonts,
// and whether it is in a builder.
const useThemedWidget = () => {
  const widgetTheme = useWidgetTheme();
  const palette = useWidgetPalette();
  const hasCustomFont = useHasCustomFont();
  const localize = useLocalize();
  const { enabled: inEditor } = useEditor((state) => ({
    enabled: state.options.enabled,
  }));

  // A stored text in the visitor's language. One that is not a multiloc, or is empty, is
  // left out, and so is the part that shows it.
  const text = (value: unknown) => {
    const multiloc = optionalMultiloc(value);
    return (multiloc && localize(multiloc)) || undefined;
  };

  return {
    widgetTheme,
    palette,
    fonts: getThemeFonts(widgetTheme, hasCustomFont),
    text,
    inEditor,
  };
};

export default useThemedWidget;
