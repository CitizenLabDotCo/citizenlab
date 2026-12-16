// The operators, and which input types and the form builder use them. The
// backend's back/lib/form_logic/operators.json is the source; operators.json
// here is a copy (npm run sync-logic-operators), which operators.test.ts
// checks.
import definition from './operators.json';
import { Operator } from './types';

// JSON imports are typed as plain strings; operators.test.ts checks that the
// file only uses known operators.
const operators = (names: string[]) => names as Operator[];

export const OPERATORS = operators(definition.operators);
export const VALUELESS_OPERATORS = operators(definition.valueless);
export const LIST_OPERATORS = operators(definition.lists);
export const EXCLUDING_OPERATORS = operators(definition.excluding);
export const BUILDER_OPERATORS = operators(definition.builder);
export const BUILDER_NUMBER_OPERATORS = operators(definition.builder_number);

const OPERATORS_BY_INPUT_TYPE = new Map<string, Operator[]>(
  definition.by_input_type.flatMap((group) =>
    group.input_types.map(
      (inputType) => [inputType, operators(group.operators)] as const
    )
  )
);

// The operators a condition may use with a question of this input type as its
// source.
export const operatorsFor = (inputType: string): Operator[] =>
  OPERATORS_BY_INPUT_TYPE.get(inputType) ??
  operators(definition.other_input_types);
