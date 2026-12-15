import { Multiloc } from 'typings';

const isMultiloc = (value: unknown): value is Multiloc =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.values(value).every((entry) => typeof entry === 'string');

export default isMultiloc;
