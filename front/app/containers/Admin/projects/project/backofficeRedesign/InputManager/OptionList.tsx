import React, { ReactNode } from 'react';

import { IconName } from 'design-system/Icon';
import Menu, { MenuItem } from 'design-system/Menu';

import ColorDot from './ColorDot';
import styles from './OptionList.module.css';

export interface Option {
  value: string;
  label: string;
  color?: string;
  icon?: IconName;
  count?: number;
  disabled?: boolean;
  disabledReason?: ReactNode;
}

interface Props {
  'aria-label': string;
  options: Option[];
  selected: string[];
  onToggle: (value: string) => void;
  selectionMode?: 'single' | 'multiple';
  // The status menu in the idea panel leaves the colours out, as the library does.
  showColors?: boolean;
  // Says why there are no options, in grey.
  emptyLabel?: string;
  // A field above the options that narrows them.
  search?: { label: string; placeholder: string };
  // Counts read as text, e.g. "14 ideas"; a count of 0 is left out.
  formatCount?: (count: number) => string;
  // A submenu that opens on the side its parent menu opened to.
  placement?: 'parent side';
}

// The menu of a MenuTrigger, SubmenuTrigger or FilterChip.
const OptionList = ({
  'aria-label': ariaLabel,
  options,
  selected,
  onToggle,
  selectionMode = 'multiple',
  showColors = true,
  emptyLabel,
  search,
  formatCount,
  placement,
}: Props) => (
  <Menu
    aria-label={ariaLabel}
    placement={placement}
    emptyState={emptyLabel}
    search={search}
    selectionMode={selectionMode}
    selectedKeys={new Set(selected)}
    disabledKeys={options
      .filter((option) => option.disabled && !option.disabledReason)
      .map((option) => option.value)}
    onAction={(key) => onToggle(String(key))}
  >
    {options.map((option) => (
      <MenuItem
        key={option.value}
        id={option.value}
        textValue={option.label}
        icon={option.icon}
        count={
          formatCount
            ? option.count
              ? formatCount(option.count)
              : undefined
            : option.count
        }
        disabledReason={option.disabled ? option.disabledReason : undefined}
      >
        <span className={styles.label}>
          {showColors && option.color && <ColorDot color={option.color} />}
          {option.label}
        </span>
      </MenuItem>
    ))}
  </Menu>
);

export default OptionList;
