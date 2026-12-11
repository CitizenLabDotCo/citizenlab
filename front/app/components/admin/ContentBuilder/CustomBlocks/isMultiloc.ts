import { Multiloc } from 'typings';

// Config values come out of the craftjs node props untyped.
const isMultiloc = (value: unknown): value is Multiloc =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.values(value).every((entry) => typeof entry === 'string');

export default isMultiloc;
