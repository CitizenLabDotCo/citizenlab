import { get, isPlainObject } from 'lodash-es';
import { CLError } from 'typings';
import { ValidationError } from 'yup';

import { isCLErrorsWrapper } from 'utils/errorUtils';

import { BuilderField } from './state';
import { createValidationSchema } from './utils';

export type ValidationSchema = ReturnType<typeof createValidationSchema>;

// A field's validation messages by the path of the attribute that has them,
// e.g. `title_multiloc.en`, `logic` or `options[2].title_multiloc.en`.
export type FieldValidationErrors = Record<string, string>;

export type ValidationErrorsByUid = Partial<
  Record<string, FieldValidationErrors>
>;

const fieldErrorPath = /^customFields\[(\d+)\]\.?(.*)$/;

// Validates the whole form at once: some rules (logic targets must come
// after their question) depend on the other fields. Keeps the first message
// per path.
export const validateFields = (
  fields: BuilderField[],
  schema: ValidationSchema
): ValidationErrorsByUid => {
  try {
    schema.validateSync({ customFields: fields }, { abortEarly: false });
    return {};
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;

    const errorsByUid: ValidationErrorsByUid = {};
    const validationErrors = error.inner.length > 0 ? error.inner : [error];
    validationErrors.forEach(({ path, message }) => {
      const match = path?.match(fieldErrorPath);
      if (!match) return;
      const field = fields.find((_, index) => String(index) === match[1]);
      if (!field) return;

      const fieldErrors = (errorsByUid[field.uid] ??= {});
      const attributePath = match[2];
      if (!(attributePath in fieldErrors)) {
        fieldErrors[attributePath] = message;
      }
    });
    return errorsByUid;
  }
};

// A field's server errors by attribute: the first error the API returned for
// each. The error code is turned into a message where it's shown.
export type ServerFieldErrors = Partial<Record<string, CLError>>;

export type SaveErrors = {
  // The fields as they were sent. A field's errors apply while it's still the
  // object that was sent: any change to it replaces the object.
  sent: BuilderField[];
  byUid: Partial<Record<string, ServerFieldErrors>>;
  staleData: boolean;
  // An error that isn't about one field, or a failed request.
  general: boolean;
};

export const noSaveErrors: SaveErrors = {
  sent: [],
  byUid: {},
  staleData: false,
  general: false,
};

// The server's errors for this field, unless it changed since it was sent.
export const serverErrorsFor = (
  saveErrors: SaveErrors,
  field: BuilderField
): ServerFieldErrors | undefined =>
  saveErrors.sent.includes(field) ? saveErrors.byUid[field.uid] : undefined;

const isCLError = (value: unknown): value is CLError =>
  isPlainObject(value) && typeof get(value, 'error') === 'string';

// update_all keys field errors by the field's position in the request.
export const mapServerErrors = (
  error: unknown,
  sent: BuilderField[]
): SaveErrors => {
  if (!isCLErrorsWrapper(error)) {
    return { ...noSaveErrors, general: true };
  }

  const saveErrors: SaveErrors = {
    sent,
    byUid: {},
    staleData: false,
    general: false,
  };
  Object.entries(error.errors).forEach(([key, value]) => {
    const field = sent.find((_, index) => String(index) === key);

    if (key === 'form') {
      const errors: unknown[] = Array.isArray(value) ? value : [];
      saveErrors.staleData = errors.some(
        (error) => isCLError(error) && error.error === 'stale_data'
      );
      saveErrors.general = !saveErrors.staleData;
    } else if (field && isPlainObject(value)) {
      const fieldErrors: ServerFieldErrors = {};
      Object.entries(value).forEach(([attribute, attributeErrors]) => {
        // Each attribute holds a list of errors (or a hash keyed by index,
        // for options); only the first one is shown.
        const first: unknown = get(attributeErrors, '0');
        if (typeof first === 'string') {
          fieldErrors[attribute] = { error: first };
        } else if (isCLError(first)) {
          fieldErrors[attribute] = first;
        }
      });
      // Also without an error that can be shown on an input: the field
      // still gets marked as having one.
      saveErrors.byUid[field.uid] = fieldErrors;
    } else {
      saveErrors.general = true;
    }
  });

  return saveErrors;
};

type VisibleErrorsParams = {
  fields: BuilderField[];
  validationErrors: ValidationErrorsByUid;
  saveErrors: SaveErrors;
  saveFailed: boolean;
  visitedUids: ReadonlySet<string>;
};

// The fields shown with errors on the canvas: validation errors once the
// field was left or a save failed, server errors while the field is unchanged.
export const fieldsWithVisibleErrors = ({
  fields,
  validationErrors,
  saveErrors,
  saveFailed,
  visitedUids,
}: VisibleErrorsParams): ReadonlySet<string> =>
  new Set(
    fields
      .filter(
        (field) =>
          (validationErrors[field.uid] &&
            (saveFailed || visitedUids.has(field.uid))) ||
          serverErrorsFor(saveErrors, field)
      )
      .map((field) => field.uid)
  );
