import React from 'react';

import {
  Box,
  CheckboxWithLabel,
  colors,
  SelectProps,
  Text,
} from '@citizenlab/cl2-component-library';
import { get } from 'lodash-es';
import { Controller, useFormContext } from 'react-hook-form';
import styled, { useTheme } from 'styled-components';
import { CLError, IOption, RHFErrors } from 'typings';

import Error, { TFieldName } from 'components/UI/Error';

import { isOptionLocked, toggleSelection } from 'utils/selectionLimit';

interface Props extends Omit<SelectProps, 'onChange'> {
  name: string;
  options: IOption[];
  scrollErrorIntoView?: boolean;
  title: string;
  maxSelections?: number;
  'aria-required'?: boolean;
}

const StyledBox = styled(Box)<{ selected: boolean; $disabled?: boolean }>`
  cursor: pointer;
  &:hover {
    box-shadow: 0 0 0 1px
      ${({ selected }) => (selected ? 'undefined' : colors.borderDark)};
  }

  ${({ $disabled }) =>
    $disabled &&
    `
    background-color: ${colors.grey100};

    &:hover {
      box-shadow: none;
    }

    /* CheckboxWithLabel sets an inline pointer cursor on its label */
    &, * {
      cursor: not-allowed !important;
    }
  `}
`;

const CheckboxMultiSelect = ({
  name,
  options,
  scrollErrorIntoView,
  disabled,
  maxSelections,
  'aria-required': ariaRequired,
}: Props) => {
  const {
    trigger,
    watch,
    setValue,
    formState: { errors: formContextErrors },
    control,
  } = useFormContext();
  const errors = get(formContextErrors, name) as RHFErrors;
  const validationError = errors?.message;

  // If an API error with a matching name has been returned from the API response, apiError is set to an array with the error message as the only item
  const apiError = errors?.error && ([errors] as CLError[]);
  const theme = useTheme();
  const checkedOptions = watch(name) || [];

  const ariaDescribedBy =
    validationError || apiError ? `${name}-error` : undefined;

  return (
    <>
      <Controller
        name={name}
        control={control}
        render={({ field: { ref }, fieldState }) => {
          const isOptionDisabled = (value?: string) =>
            disabled || isOptionLocked(checkedOptions, value, maxSelections);
          // The form focuses this option when the question is invalid. Past a
          // lowered maximum, the first option can be locked, and a disabled
          // checkbox can't take focus.
          const focusTarget =
            options.find((option) => !isOptionDisabled(option.value)) ??
            options[0];

          return (
            <Box
              display="block"
              as="fieldset"
              border="none"
              p="0px"
              aria-required={ariaRequired}
              aria-invalid={fieldState.error ? true : undefined}
              aria-describedby={ariaDescribedBy}
            >
              {options.map((option) => {
                const optionDisabled = isOptionDisabled(option.value);

                return (
                  <StyledBox
                    mb="12px"
                    border={
                      checkedOptions.includes(option.value)
                        ? `2px solid ${
                            optionDisabled
                              ? colors.grey400
                              : theme.colors.tenantPrimary
                          }`
                        : `1px solid ${
                            optionDisabled
                              ? colors.grey400
                              : theme.colors.borderDark
                          }`
                    }
                    key={option.value}
                    borderRadius="3px"
                    selected={checkedOptions.includes(option.value)}
                    $disabled={optionDisabled}
                  >
                    <CheckboxWithLabel
                      size="20px"
                      padding="18px 20px 18px 20px"
                      checkedColor={'tenantPrimary'}
                      label={
                        <Text m="0px" color="black">
                          {option.label}
                        </Text>
                      }
                      ariaLabel={option.label}
                      checked={checkedOptions.includes(option.value)}
                      usePrimaryBorder={false}
                      disabled={optionDisabled}
                      setRef={
                        option.value === focusTarget.value
                          ? (el) => ref(el)
                          : undefined
                      }
                      ariaInvalid={!!fieldState.error}
                      ariaDescribedBy={ariaDescribedBy}
                      onChange={() => {
                        // Checkbox still calls onChange on click when disabled
                        if (optionDisabled) return;

                        setValue(
                          name,
                          toggleSelection(
                            checkedOptions,
                            option.value,
                            maxSelections
                          )
                        );
                        // Only clear an error that is already shown. A minimum
                        // checked on every click would show an error, and
                        // scroll to it, while people are choosing.
                        if (errors) trigger(name);
                      }}
                    />
                  </StyledBox>
                );
              })}
            </Box>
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

export default CheckboxMultiSelect;
