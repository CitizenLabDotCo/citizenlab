import React, { ReactNode } from 'react';

import { RadioGroup as AriaRadioGroup } from 'react-aria-components';

import {
  ReasonKeysContext,
  useGuardedValue,
  useReasonKeys,
} from '../disabledReason/reasonKeys';
import { FieldLabel, fieldStyles } from '../Field';

import { RadioGroupLook, RadioGroupLookContext } from './look';
import styles from './RadioGroup.module.css';
import '../tokens.css';

type LabelProps =
  | {
      label: ReactNode;
      'aria-label'?: undefined;
      'aria-labelledby'?: undefined;
    }
  // Without a visible label (the heading above already names it) the group needs an aria-label.
  | { label?: undefined; 'aria-label': string; 'aria-labelledby'?: undefined }
  // Or the id of the text that names it.
  | { label?: undefined; 'aria-label'?: undefined; 'aria-labelledby': string };

type RadioGroupProps = LabelProps & {
  // Radio items.
  children: ReactNode;
  value?: string | null;
  onChange?: (value: string) => void;
  name?: string;
  // Side by side: a short choice nested under a setting row.
  orientation?: 'vertical' | 'horizontal';
  // Rows: a bordered list of choices with descriptions, the chosen one filled.
  variant?: RadioGroupLook['variant'];
  // Large: Body 14/20 labels, as in a form dialog.
  size?: RadioGroupLook['size'];
};

const RadioGroup = ({
  label,
  children,
  value,
  onChange,
  name,
  orientation = 'vertical',
  variant = 'default',
  size = 'default',
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}: RadioGroupProps) => {
  // A Radio with a disabled reason takes focus (arrow keys included) but is never chosen.
  const reasonKeys = useReasonKeys();
  const [currentValue, handleChange] = useGuardedValue<string | null>(
    value,
    null,
    (newValue) => {
      if (newValue !== null) onChange?.(newValue);
    },
    (next) => next !== null && reasonKeys.has(next)
  );

  return (
    <ReasonKeysContext.Provider value={reasonKeys}>
      <RadioGroupLookContext.Provider value={{ variant, size }}>
        <AriaRadioGroup
          className={fieldStyles.field}
          value={currentValue}
          onChange={handleChange}
          name={name}
          orientation={orientation}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
        >
          {label !== undefined && <FieldLabel>{label}</FieldLabel>}
          <div
            className={`${styles.options} ${
              variant === 'rows' ? styles.rows : ''
            }`}
            data-orientation={orientation}
          >
            {children}
          </div>
        </AriaRadioGroup>
      </RadioGroupLookContext.Provider>
    </ReasonKeysContext.Provider>
  );
};

export { default as Radio } from './Radio';

export default RadioGroup;
