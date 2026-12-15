import React, { ReactNode, useContext } from 'react';

import {
  Autocomplete,
  Key,
  Menu as AriaMenu,
  Input,
  Popover,
  SearchField,
  Selection,
  useFilter,
} from 'react-aria-components';

import {
  ReasonKeysContext,
  togglesReasonKey,
  useGuardedValue,
  useReasonKeys,
} from '../disabledReason/reasonKeys';
import surfaces from '../surfaces.module.css';

import CardMenuContext from './CardMenuContext';
import styles from './Menu.module.css';
import MenuSideContext, { parentSidePlacement } from './MenuSideContext';
import '../tokens.css';

export { MenuTrigger, SubmenuTrigger } from 'react-aria-components';
export { default as MenuItem } from './MenuItem';
export { default as MenuSeparator } from './MenuSeparator';
export { default as SubmenuDialog } from './SubmenuDialog';

type MenuProps = {
  // MenuItem, MenuSeparator and SubmenuTrigger.
  children: ReactNode;
  'aria-label'?: string;
  selectionMode?: 'single' | 'multiple';
  selectedKeys?: Selection;
  onSelectionChange?: (keys: Selection) => void;
  disabledKeys?: Iterable<Key>;
  onAction?: (key: Key) => void;
  // A top-level menu opens below, start-aligned; a submenu opens to the end.
  // `parent side`: a submenu that opens on the side its parent menu opened
  // to, e.g. the third level of a menu that had no room at the end.
  placement?: 'bottom end' | 'parent side';
  // One grey line instead of the items when there are none, e.g. "No auto tags yet".
  emptyState?: string;
  // 220: a toolbar's menu of filters. 360: a list of records, such as
  // earlier chats, each label and description on one line, cut with "…".
  width?: 220 | 360;
  // A field above the items that narrows them as you type; the items then
  // scroll after eight rows.
  search?: { label: string; placeholder: string };
};

// Pair it with a design-system Button (hasMenu) inside MenuTrigger, or with a
// MenuItem inside SubmenuTrigger.
const Menu = ({
  children,
  'aria-label': ariaLabel,
  selectionMode,
  selectedKeys,
  onSelectionChange,
  disabledKeys,
  onAction,
  placement,
  emptyState,
  width,
  search,
}: MenuProps) => {
  // A MenuItem with a disabled reason takes focus but its action and selection are dropped.
  const reasonKeys = useReasonKeys();
  const [currentKeys, handleSelectionChange] = useGuardedValue<Selection>(
    selectedKeys,
    new Set(),
    onSelectionChange,
    (next, current) => togglesReasonKey(reasonKeys, next, current)
  );
  const hasSelection = selectionMode !== undefined;
  const inCard = useContext(CardMenuContext);
  const parentSide = useContext(MenuSideContext);
  const { contains } = useFilter({ sensitivity: 'base' });

  const handleAction = (key: Key) => {
    if (reasonKeys.has(key)) return;
    onAction?.(key);
  };

  const menu = (
    <AriaMenu
      aria-label={ariaLabel}
      selectionMode={selectionMode}
      selectedKeys={hasSelection ? currentKeys : undefined}
      onSelectionChange={hasSelection ? handleSelectionChange : undefined}
      disabledKeys={disabledKeys}
      onAction={handleAction}
      renderEmptyState={
        emptyState
          ? () => <p className={styles.empty}>{emptyState}</p>
          : undefined
      }
      className={search ? styles.searchedMenu : styles.menu}
    >
      {children}
    </AriaMenu>
  );

  return (
    <Popover
      placement={
        placement === 'parent side'
          ? parentSidePlacement(parentSide)
          : placement ?? (inCard ? 'bottom end' : undefined)
      }
      className={[
        surfaces.dropdown,
        styles.popover,
        inCard && styles.cardPopover,
        width === 220 && styles.width220,
        width === 360 && styles.width360,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {({ placement: side }) => (
        <MenuSideContext.Provider value={side}>
          <ReasonKeysContext.Provider value={reasonKeys}>
            {search ? (
              <Autocomplete filter={contains}>
                <SearchField
                  aria-label={search.label}
                  className={styles.search}
                  autoFocus
                >
                  <Input
                    className={styles.searchInput}
                    placeholder={search.placeholder}
                  />
                </SearchField>
                {menu}
              </Autocomplete>
            ) : (
              menu
            )}
          </ReasonKeysContext.Provider>
        </MenuSideContext.Provider>
      )}
    </Popover>
  );
};

export default Menu;
