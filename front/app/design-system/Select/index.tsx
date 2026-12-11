import React, { ReactNode } from 'react';

import {
  Button,
  Key,
  Label,
  Select as AriaSelect,
  SelectValue,
} from 'react-aria-components';

import {
  ReasonKeysContext,
  useGuardedValue,
  useReasonKeys,
} from '../disabledReason/reasonKeys';
import { FieldHelp, FieldLabel, fieldStyles } from '../Field';
import Icon from '../Icon';
import ListBox, { ListBoxPopover } from '../ListBox';

import styles from './Select.module.css';
import '../tokens.css';

type LabelProps =
  | { label: ReactNode; 'aria-label'?: undefined }
  // Without a visible label (a heading or the row already names it) it needs an aria-label.
  | { label?: undefined; 'aria-label': string };

type LayoutProps =
  | { layout?: 'stacked'; labelTooltip?: string; size?: 36 | 32 }
  // Inline: the label on the left of a row and a compact grey select on the
  // right, as in the project context of the settings modal.
  // Pill: the label right before a grey pill that fits its value (Figma Pill
  // picker), as in the context of New project.
  // Both have one compact size and a plain label without a tooltip.
  | { layout: 'inline' | 'pill'; labelTooltip?: never; size?: never };

type SelectProps<T extends object> = LabelProps &
  LayoutProps & {
    // ListBoxOption elements, or a function of each item when `items` is set.
    children: ReactNode | ((item: T) => ReactNode);
    items?: Iterable<T>;
    value?: Key | null;
    onChange?: (value: Key | null) => void;
    placeholder?: string;
    description?: ReactNode;
    errorMessage?: ReactNode;
    isInvalid?: boolean;
    // Shows a value that can't be changed here, e.g. the only choice there is.
    isDisabled?: boolean;
    id?: string;
    'data-cy'?: string;
  };

const Select = <T extends object>({
  label,
  children,
  items,
  value,
  onChange,
  placeholder,
  labelTooltip,
  description,
  errorMessage,
  size = 36,
  layout = 'stacked',
  isInvalid,
  isDisabled,
  id,
  'aria-label': ariaLabel,
  'data-cy': dataCy,
}: SelectProps<T>) => {
  const reasonKeys = useReasonKeys();
  const [currentValue, handleChange] = useGuardedValue<Key | null>(
    value,
    null,
    onChange,
    (next) => next !== null && reasonKeys.has(next)
  );

  const inline = layout === 'inline' || layout === 'pill';

  return (
    <ReasonKeysContext.Provider value={reasonKeys}>
      <AriaSelect
        className={`${styles.field} ${inline ? styles.inline : ''} ${
          layout === 'pill' ? styles.pill : ''
        }`}
        value={currentValue}
        onChange={handleChange}
        placeholder={placeholder}
        isInvalid={isInvalid}
        isDisabled={isDisabled}
        id={id}
        aria-label={ariaLabel}
        data-cy={dataCy}
      >
        {label !== undefined &&
          (inline ? (
            <Label className={styles.inlineLabel}>{label}</Label>
          ) : (
            <FieldLabel tooltip={labelTooltip}>{label}</FieldLabel>
          ))}
        <div className={fieldStyles.control}>
          <Button
            className={
              inline
                ? styles.compact
                : `${styles.button} ${styles[`size${size}`]}`
            }
          >
            {/* Only the label text: the option's icon stays in the list. */}
            <SelectValue className={styles.value}>
              {({ isPlaceholder, selectedText, defaultChildren }) =>
                isPlaceholder ? defaultChildren : selectedText
              }
            </SelectValue>
            <Icon name="chevron-down-12" className={styles.chevron} />
          </Button>
          <FieldHelp description={description} errorMessage={errorMessage} />
        </div>
        <ListBoxPopover>
          <ListBox items={items}>{children}</ListBox>
        </ListBoxPopover>
      </AriaSelect>
    </ReasonKeysContext.Provider>
  );
};

export default Select;
