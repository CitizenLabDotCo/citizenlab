import { useCallback, useState } from 'react';

import { CLError } from 'typings';

import { BuilderField } from 'components/FormBuilder/edit/state';
import {
  FieldValidationErrors,
  ServerFieldErrors,
} from 'components/FormBuilder/edit/validation';

export type FieldAttribute = keyof BuilderField;

// What to show under an input: a validation message, an error the server
// returned (its code is translated where it's shown), or both.
export type SettingError = {
  message?: string;
  apiError?: CLError;
};

// What the settings of the open field work with.
export type FieldEditor = {
  field: BuilderField;
  update: (changes: Partial<BuilderField>) => void;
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
  field: BuilderField;
  onChange: (uid: string, changes: Partial<BuilderField>) => void;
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

  const { uid } = field;
  const update = useCallback(
    (changes: Partial<BuilderField>) => onChange(uid, changes),
    [onChange, uid]
  );

  return {
    field,
    update,
    error: (attribute) => {
      const message =
        validationErrors && (showAllErrors || touched.has(attribute))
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
