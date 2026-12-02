import React from 'react';

import { Box, Input } from '@citizenlab/cl2-component-library';

import { SettingError } from '../fieldEditor';

import SettingErrorMessage from './SettingErrorMessage';

type Props = {
  id: string;
  // Undefined when empty.
  value: number | null | undefined;
  onChange: (value: number | undefined) => void;
  onBlur?: () => void;
  min?: number;
  max?: number;
  placeholder?: string;
  error?: SettingError;
};

// Enter would otherwise submit, which closes the settings.
const preventEnter = (event: React.KeyboardEvent) => {
  if (event.key === 'Enter') event.preventDefault();
};

const SettingNumberInput = ({
  id,
  value,
  onChange,
  onBlur,
  min,
  max,
  placeholder,
  error,
}: Props) => {
  const errorId = error ? `${id}-error` : undefined;

  return (
    <Box width="100%">
      <Input
        id={id}
        type="number"
        size="small"
        value={value === null || value === undefined ? '' : String(value)}
        onChange={(text) => {
          const number = Number(text);
          onChange(text === '' || Number.isNaN(number) ? undefined : number);
        }}
        onBlur={onBlur}
        onKeyDown={preventEnter}
        min={min === undefined ? undefined : String(min)}
        max={max === undefined ? undefined : String(max)}
        placeholder={placeholder}
        ariaInvalid={!!error}
        ariaDescribedBy={errorId}
      />
      <SettingErrorMessage id={errorId} error={error} />
    </Box>
  );
};

export default SettingNumberInput;
