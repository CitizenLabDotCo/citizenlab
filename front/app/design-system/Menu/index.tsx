import React, { ReactNode, useContext } from 'react';

import {
  Key,
  Menu as AriaMenu,
  Popover,
  Selection,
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
import '../tokens.css';

export { MenuTrigger, SubmenuTrigger } from 'react-aria-components';
export { default as MenuItem } from './MenuItem';
export { default as MenuSeparator } from './MenuSeparator';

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
  placement?: 'bottom end';
  // One grey line instead of the items when there are none, e.g. "No auto tags yet".
  emptyState?: string;
  // A list of records, such as earlier chats: wider, each label and
  // description on one line, cut with "…".
  width?: 360;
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

  const handleAction = (key: Key) => {
    if (reasonKeys.has(key)) return;
    onAction?.(key);
  };

  return (
    <Popover
      placement={placement ?? (inCard ? 'bottom end' : undefined)}
      className={[
        surfaces.dropdown,
        styles.popover,
        inCard && styles.cardPopover,
        width === 360 && styles.width360,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <ReasonKeysContext.Provider value={reasonKeys}>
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
          className={styles.menu}
        >
          {children}
        </AriaMenu>
      </ReasonKeysContext.Provider>
    </Popover>
  );
};

export default Menu;
