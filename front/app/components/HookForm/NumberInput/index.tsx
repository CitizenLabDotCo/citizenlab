import React, { useState } from 'react';

import {
  Input as InputComponent,
  InputProps,
  Box,
} from '@citizenlab/cl2-component-library';
import { get } from 'lodash-es';
import { Controller, useFormContext } from 'react-hook-form';
import { CLError, RHFErrors } from 'typings';

import Error, { TFieldName } from 'components/UI/Error';

// The number a respondent typed, or undefined when the field is empty or holds
// no number yet (a number input reports '' for "-" or "1e").
export const parseNumber = (text: string): number | undefined => {
  if (text.trim() === '') return undefined;
  const number = Number(text);
  return Number.isFinite(number) ? number : undefined;
};

// Answers are numbers, but older form state may still hold the typed text.
const asNumber = (value: unknown) => {
  if (typeof value === 'number') return value;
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
  const {
    formState: { errors: formContextErrors },
    control,
  } = useFormContext();

  const errors = get(formContextErrors, name) as RHFErrors;
  const validationError = errors?.message;
  const apiError = errors?.error && ([errors] as CLError[]);
  const ariaDescribedBy =
    validationError || apiError ? `${name}-error` : undefined;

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
            ariaDescribedBy={ariaDescribedBy}
            {...rest}
          />
        )}
      />
      {validationError && (
        <Error
          id={`${name}-error`}
          marginTop="8px"
          marginBottom="8px"
          text={validationError}
          scrollIntoView={scrollErrorIntoView}
          liveRegion={false}
        />
      )}
      {apiError && (
        <Error
          id={`${name}-error`}
          fieldName={fieldName || (name as TFieldName)}
          apiErrors={apiError}
          marginTop="8px"
          marginBottom="8px"
          scrollIntoView={scrollErrorIntoView}
        />
      )}
    </Box>
  );
};

export default NumberInput;
