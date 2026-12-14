import React from 'react';

import {
  Input as InputComponent,
  InputProps,
  Box,
} from '@citizenlab/cl2-component-library';
import { Controller, useFormContext } from 'react-hook-form';

import FieldErrors from 'components/HookForm/FieldErrors';
import useFieldErrors from 'components/HookForm/FieldErrors/useFieldErrors';
import { TFieldName } from 'components/UI/Error';

export interface Props extends InputProps {
  name: string;
  fieldName?: TFieldName;
  scrollErrorIntoView?: boolean;
}

const Input = ({
  name,
  fieldName,
  type = 'text',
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
          <InputComponent
            id={name}
            type={type}
            setRef={(el) => {
              field.ref(el);
            }}
            ariaInvalid={!!fieldState.error}
            ariaDescribedBy={errorId}
            {...field}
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

export default Input;
