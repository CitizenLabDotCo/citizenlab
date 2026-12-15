import React, { ReactNode } from 'react';

import {
  Button,
  Key,
  Select as AriaSelect,
  SelectValue,
} from 'react-aria-components';

import { FieldHelp, FieldLabel, fieldStyles } from '../../Field';
import Icon from '../../Icon';
import ListBox, { ListBoxPopover } from '../../ListBox';
import styles from '../../Select/Select.module.css';
import '../../tokens.css';

type LabelProps =
  | { label: ReactNode; 'aria-label'?: undefined }
  // Without a visible label (a heading or the row already names it) it needs an aria-label.
  | { label?: undefined; 'aria-label': string };

type Props<T extends object> = LabelProps & {
  // ListBoxOption elements, or a function of each item when `items` is set.
  children: ReactNode | ((item: T) => ReactNode);
  items?: Iterable<T>;
  value: Key[];
  onChange: (value: Key[]) => void;
  placeholder?: string;
  size?: 36 | 32;
  errorMessage?: ReactNode;
  isInvalid?: boolean;
  'data-cy'?: string;
};

// A Select that keeps several values: the list stays open while options are
// ticked, and the field lists the picked ones.
const MultiSelect = <T extends object>({
  label,
  children,
  items,
  value,
  onChange,
  placeholder,
  size = 36,
  errorMessage,
  isInvalid,
  'aria-label': ariaLabel,
  'data-cy': dataCy,
}: Props<T>) => (
  <AriaSelect
    selectionMode="multiple"
    className={styles.field}
    value={value}
    onChange={onChange}
    placeholder={placeholder}
    isInvalid={isInvalid}
    aria-label={ariaLabel}
    data-cy={dataCy}
  >
    {label !== undefined && <FieldLabel>{label}</FieldLabel>}
    <div className={fieldStyles.control}>
      <Button className={`${styles.button} ${styles[`size${size}`]}`}>
        <SelectValue className={styles.value}>
          {({ isPlaceholder, selectedText, defaultChildren }) =>
            isPlaceholder ? defaultChildren : selectedText
          }
        </SelectValue>
        <Icon name="chevron-down-12" className={styles.chevron} />
      </Button>
      <FieldHelp errorMessage={errorMessage} />
    </div>
    <ListBoxPopover>
      <ListBox items={items}>{children}</ListBox>
    </ListBoxPopover>
  </AriaSelect>
);

export default MultiSelect;
