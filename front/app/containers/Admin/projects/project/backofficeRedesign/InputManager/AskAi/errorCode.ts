// The error code of a refused question. A network failure has no error body,
// so the body is checked before it is read.
const errorCode = (error: unknown) => {
  if (typeof error !== 'object' || error === null || !('errors' in error)) {
    return undefined;
  }
  const { errors } = error;
  if (typeof errors !== 'object' || errors === null || !('base' in errors)) {
    return undefined;
  }
  const { base } = errors;
  if (!Array.isArray(base)) return undefined;

  const [first]: unknown[] = base;
  return typeof first === 'object' &&
    first !== null &&
    'error' in first &&
    typeof first.error === 'string'
    ? first.error
    : undefined;
};

export default errorCode;
