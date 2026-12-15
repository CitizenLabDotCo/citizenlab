import { get } from 'lodash-es';
import { useFormContext } from 'react-hook-form';
import { CLError, RHFErrors } from 'typings';

// The validation and API errors of a form field, and the id the field's
// aria-describedby points to while it has one.
const useFieldErrors = (name: string) => {
  const {
    formState: { errors: formContextErrors },
  } = useFormContext();

  const errors = get(formContextErrors, name) as RHFErrors;
  const validationError = errors?.message;
  // An API error for this field becomes a one-item list, as Error expects.
  const apiError = errors?.error && ([errors] as CLError[]);
  const errorId = validationError || apiError ? `${name}-error` : undefined;

  return { validationError, apiError, errorId };
};

export default useFieldErrors;
