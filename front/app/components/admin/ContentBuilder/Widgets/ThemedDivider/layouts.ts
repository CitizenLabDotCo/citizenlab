import { ComponentType } from 'react';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import Calm from './Calm';
import Civic from './Civic';
import Friendly from './Friendly';

const THEMED_DIVIDER_LAYOUTS: Record<WidgetTheme, ComponentType> = {
  friendly: Friendly,
  calm: Calm,
  civic: Civic,
};

export default THEMED_DIVIDER_LAYOUTS;
