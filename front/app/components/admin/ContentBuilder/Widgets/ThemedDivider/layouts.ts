import { ComponentType } from 'react';

import { BrandStyle } from 'hooks/useBrandStyle';

import Editorial from './Editorial';
import Friendly from './Friendly';
import Magazine from './Magazine';

// Kept apart from the widget so a screen outside the builders can show a style
// without importing craft.js.
const LIBRARY_DIVIDER_LAYOUTS: Record<BrandStyle, ComponentType> = {
  editorial: Editorial,
  friendly: Friendly,
  magazine: Magazine,
};

export default LIBRARY_DIVIDER_LAYOUTS;
