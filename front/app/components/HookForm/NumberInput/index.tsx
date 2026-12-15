import React, { useState } from 'react';

import {
  Input as InputComponent,
  InputProps,
  Box,
} from '@citizenlab/cl2-component-library';
import { Controller, useFormContext } from 'react-hook-form';

import FieldErrors from 'components/HookForm/FieldErrors';
import useFieldErrors from 'components/HookForm/FieldErrors/useFieldErrors';
import { TFieldName } from 'components/UI/Error';

// The number a respondent typed, or undefined when the field is empty or holds
// no number yet (a number input reports '' for "-" or "1e").
export const parseNumber = (text: string): number | undefined => {
  if (text.trim() === '') return undefined;
  const number = Number(text);
  return Number.isFinite(number) ? number : undefined;
};

// Answers are numbers, but an imported answer may still be text.
const asNumber = (value: unknown) => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  return typeof value === 'string' ? parseNumber(value) : undefined;
};

const toText = (value: unknown) => {
  const number = asNumber(value);
  return number === undefined ? '' : number.toString();
};

type NumberFieldProps = Omit<InputProps, 'value' | 'onChange' | 'type'> & {
  value: unknown;
  onChange: (value: number | null) => void;
};

// Keeps the text as typed, so "1.0" can become "1.05": rendering the stored
// number would turn it into "1".
const NumberField = ({ value, onChange, ...rest }: NumberFieldProps) => {
  const [text, setText] = useState(() => toText(value));
  const number = asNumber(value);

  // The answer was changed elsewhere (a draft loaded, a hidden answer cleared).
  if (parseNumber(text) !== number) {
    setText(toText(value));
  }

  return (
    <InputComponent
      {...rest}
      type="number"
      value={text}
      onChange={(newText) => {
        setText(newText);
        // Not undefined: React Hook Form would show the default value again.
        onChange(parseNumber(newText) ?? null);
      }}
    />
  );
};

export interface Props extends Omit<InputProps, 'type' | 'value' | 'onChange'> {
  name: string;
  fieldName?: TFieldName;
  scrollErrorIntoView?: boolean;
}

// A number input whose form value is a number, or null when empty. A plain
// number input would store the browser's text ("18").
const NumberInput = ({
  name,
  fieldName,
  scrollErrorIntoView,
  ...rest
}: Props) => {
  const { control } = useFormContext();
  const { errorId } = useFieldErrors(name);

  return (
    <Box width="100%">
      <Controller
        name={name}
        control={control}
        render={({ field, fieldState }) => (
          <NumberField
            id={name}
            name={field.name}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            setRef={(el) => {
              field.ref(el);
            }}
            ariaInvalid={!!fieldState.error}
            ariaDescribedBy={errorId}
            {...rest}
          />
        )}
      />
      <FieldErrors
        name={name}
        fieldName={fieldName}
        scrollErrorIntoView={scrollErrorIntoView}
      />
    </Box>
  );
};

export default NumberInput;
