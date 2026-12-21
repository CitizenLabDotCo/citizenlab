import { useCallback, useState } from 'react';

import { CLError } from 'typings';

import { IFlatCustomField } from 'api/custom_fields/types';

import {
  FieldValidationErrors,
  ServerFieldErrors,
} from 'components/FormBuilder/edit/validation';

export type FieldAttribute = keyof IFlatCustomField;

// A function gets the field as it is when the change is applied: a change made
// after a request (e.g. an upload) keeps the edits made meanwhile.
export type FieldChange =
  | Partial<IFlatCustomField>
  | ((field: IFlatCustomField) => Partial<IFlatCustomField>);

// What to show under an input: a validation message, an error the server
// returned (its code is translated where it's shown), or both.
export type SettingError = {
  message?: string;
  apiError?: CLError;
};

// What the settings of the open field work with.
export type FieldEditor = {
  field: IFlatCustomField;
  update: (change: FieldChange) => void;
  error: (attribute: FieldAttribute) => SettingError | undefined;
  // Validation errors of an attribute show once it was left (or a save
  // failed), not while it's still being filled in.
  touch: (attribute: FieldAttribute) => void;
};

const firstMessage = (
  errors: FieldValidationErrors,
  attribute: FieldAttribute
) => {
  const entry = Object.entries(errors).find(
    ([path]) =>
      path === attribute ||
      path.startsWith(`${attribute}.`) ||
      path.startsWith(`${attribute}[`)
  );
  return entry?.[1];
};

type Params = {
  field: IFlatCustomField;
  onChange: (id: string, change: FieldChange) => void;
  validationErrors: FieldValidationErrors | undefined;
  serverErrors: ServerFieldErrors | undefined;
  showAllErrors: boolean;
};

export const useFieldEditor = ({
  field,
  onChange,
  validationErrors,
  serverErrors,
  showAllErrors,
}: Params): FieldEditor => {
  const [touched, setTouched] = useState<ReadonlySet<FieldAttribute>>(
    new Set()
  );

  const { id } = field;
  const update = useCallback(
    (change: FieldChange) => onChange(id, change),
    [onChange, id]
  );

  return {
    field,
    update,
    error: (attribute) => {
      // Logic errors show right away, as on the canvas.
      const message =
        validationErrors &&
        (showAllErrors || touched.has(attribute) || attribute === 'logic')
          ? firstMessage(validationErrors, attribute)
          : undefined;
      const apiError = serverErrors?.[attribute];
      return message || apiError ? { message, apiError } : undefined;
    },
    touch: (attribute) => {
      setTouched((current) =>
        current.has(attribute) ? current : new Set(current).add(attribute)
      );
    },
  };
};
