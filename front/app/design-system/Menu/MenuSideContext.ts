import { createContext } from 'react';

import type { PopoverRenderProps } from 'react-aria-components';

type Side = PopoverRenderProps['placement'];

// The side a menu opened to, for the submenus inside it.
const MenuSideContext = createContext<Side>(null);

// A submenu on its parent's side: to the left when the parent opened to the
// left, e.g. at the window's end; otherwise React Aria's default, to the end.
export const parentSidePlacement = (parentSide: Side) =>
  parentSide === 'left' ? ('left top' as const) : undefined;

export default MenuSideContext;
