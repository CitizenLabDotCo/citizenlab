// Whether the API refused with `code` on `field`. Analysis errors come as
// `{ errors: { name: [{ error: 'taken' }] } }`.
const hasError = (error: unknown, field: string, code: string) => {
  if (typeof error !== 'object' || error === null || !('errors' in error)) {
    return false;
  }
  const { errors } = error;
  if (typeof errors !== 'object' || errors === null || !(field in errors)) {
    return false;
  }
  const details: unknown = Reflect.get(errors, field);

  return (
    Array.isArray(details) &&
    details.some(
      (detail: unknown) =>
        typeof detail === 'object' &&
        detail !== null &&
        'error' in detail &&
        detail.error === code
    )
  );
};

// An analysis tag's name is taken.
export const isNameTaken = (error: unknown) => hasError(error, 'name', 'taken');

// The phase has no main analysis to make: its form has no question an
// analysis can read.
export const isNoAnalysis = (error: unknown) =>
  hasError(error, 'base', 'no_analysis');
