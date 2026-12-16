import React from 'react';

import { Controller, useFormContext } from 'react-hook-form';
import { CLError, IOption, RHFErrors } from 'typings';

import Error, { TFieldName } from 'components/UI/Error';
import MultipleSelectComponent, {
  Props as MultipleSelectComponentProps,
} from 'components/UI/MultipleSelect';

interface Props
  extends Omit<MultipleSelectComponentProps, 'onChange' | 'value'> {
  name: string;
  scrollErrorIntoView?: boolean;
  // Validate on submit instead of on every change, then re-validate only to
  // clear an error that is already shown. Forms that never submit, such as
  // the widget builder, rely on validation on change to show their errors.
  deferValidation?: boolean;
}

const MultipleSelect = ({
  name,
  scrollErrorIntoView,
  deferValidation,
  ...rest
}: Props) => {
  const {
    trigger,
    setValue,
    formState: { errors: formContextErrors },
    control,
  } = useFormContext();

  const errors = formContextErrors[name] as RHFErrors;
  const validationError = errors?.message;

  const apiError = errors?.error && ([errors] as CLError[]);

  const ariaDescribedBy =
    validationError || apiError ? `${name}-error` : undefined;

  return (
    <>
      <Controller
        name={name}
        control={control}
        render={({ field: { ref, ...field }, fieldState }) => {
          return (
            <MultipleSelectComponent
              inputId={name}
              setRef={(instance) => {
                ref(instance);
              }}
              ariaInvalid={!!fieldState.error}
              ariaDescribedBy={ariaDescribedBy}
              {...field}
              {...rest}
              onChange={(newOption: IOption[]) => {
                setValue(
                  name,
                  newOption.map((o) => o.value),
                  {
                    shouldDirty: true,
                  }
                );
                if (!deferValidation || errors) trigger(name);
              }}
            />
          );
        }}
      />
      {validationError && (
        <Error
          id={`${name}-error`}
          marginTop="8px"
          marginBottom="8px"
          text={validationError}
          scrollIntoView={scrollErrorIntoView}
        />
      )}
      {apiError && (
        <Error
          id={`${name}-error`}
          fieldName={name as TFieldName}
          apiErrors={apiError}
          marginTop="8px"
          marginBottom="8px"
          scrollIntoView={scrollErrorIntoView}
        />
      )}
    </>
  );
};

export default MultipleSelect;
