import { ComponentType } from 'react';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import Editorial from './Editorial';
import Friendly from './Friendly';
import Magazine from './Magazine';

// Kept apart from the widget so a screen outside the builders can show a theme
// without importing craft.js.
const THEMED_DIVIDER_LAYOUTS: Record<WidgetTheme, ComponentType> = {
  editorial: Editorial,
  friendly: Friendly,
  magazine: Magazine,
};

export default THEMED_DIVIDER_LAYOUTS;
