import { WidgetTheme } from 'hooks/useWidgetTheme';

import fluid from './fluid';

// The space between a themed widget's header and its items, the design's own.
export const itemsGap = (widgetTheme: WidgetTheme, width: number) =>
  ({
    friendly: fluid(48, 7, 112, width),
    calm: fluid(32, 4.4, 64, width),
    civic: width <= 600 ? '48px' : fluid(40, 5, 72, width),
  }[widgetTheme]);
