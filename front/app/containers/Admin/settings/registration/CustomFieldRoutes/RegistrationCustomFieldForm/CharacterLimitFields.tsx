import React from 'react';

import { get, isPlainObject } from 'lodash-es';
import { FieldError, useController, useFormContext } from 'react-hook-form';
import { CLError } from 'typings';

import CharacterLimitSettings from 'components/FormBuilder/components/FormBuilderSettings/CharacterLimitSettings';
import { SettingError } from 'components/FormBuilder/components/FormBuilderSettings/fieldEditor';

type CharacterLimitValues = {
  min_characters: number | null | undefined;
  max_characters: number | null | undefined;
};

// handleHookFormSubmissionError stores the API's error object as the field's
// error, next to the message a validation error has.
const isCLError = (error: unknown): error is CLError =>
  isPlainObject(error) && typeof get(error, 'error') === 'string';

const toSettingError = (
  error: FieldError | undefined
): SettingError | undefined => {
  if (!error) return undefined;
  return {
    message: error.message,
    apiError: isCLError(error) ? error : undefined,
  };
};

const CharacterLimitFields = () => {
  const { control } = useFormContext<CharacterLimitValues>();
  const { field: min, fieldState: minState } = useController({
    control,
    name: 'min_characters',
  });
  const { field: max, fieldState: maxState } = useController({
    control,
    name: 'max_characters',
  });

  return (
    <CharacterLimitSettings
      minCharacters={min.value}
      maxCharacters={max.value}
      onMinCharactersChange={(value) => min.onChange(value ?? null)}
      onMaxCharactersChange={(value) => max.onChange(value ?? null)}
      onMinCharactersBlur={min.onBlur}
      onMaxCharactersBlur={max.onBlur}
      minCharactersError={toSettingError(minState.error)}
      maxCharactersError={toSettingError(maxState.error)}
    />
  );
};

export default CharacterLimitFields;
