// Whether the API refused an analysis tag's name as taken. Analysis errors
// come as `{ errors: { name: [{ error: 'taken' }] } }`.
export const isNameTaken = (error: unknown) => {
  if (typeof error !== 'object' || error === null || !('errors' in error)) {
    return false;
  }
  const { errors } = error;
  if (typeof errors !== 'object' || errors === null || !('name' in errors)) {
    return false;
  }
  const { name } = errors;

  return (
    Array.isArray(name) &&
    name.some(
      (detail: unknown) =>
        typeof detail === 'object' &&
        detail !== null &&
        'error' in detail &&
        detail.error === 'taken'
    )
  );
};
