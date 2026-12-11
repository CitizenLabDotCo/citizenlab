import { WidgetTheme } from 'hooks/useWidgetTheme';

import { Surface } from './colorSchemes';
import { ThemeFonts } from './fonts';
import { mix } from './palette';

// What every themed widget's layout draws with.
export type ViewBase = {
  widgetTheme: WidgetTheme;
  // The colours of the combination the admin picked, or the theme's default.
  surface: Surface;
  fonts: ThemeFonts;
  // The widget's own width: the design's sizes and breakpoints follow it, not the window.
  width: number;
};

// The design's greys: the text colour mixed into the panel.
export const grey = (
  surface: Surface,
  role: 'eyebrow' | 'body' | 'small' | 'heading' | 'line'
) => mix(surface.text, surface.greys[role], surface.panel);
