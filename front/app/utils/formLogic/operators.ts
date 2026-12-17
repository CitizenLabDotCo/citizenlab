// The operators, and which input types and the form builder use them. The
// backend's back/lib/form_logic/operators.json is the source; operators.json
// here is a copy (npm run sync-logic-operators), which operators.test.ts
// checks.
import definition from './operators.json';
import { Operator } from './types';

// JSON imports are typed as plain strings; operators.test.ts checks that the
// file only uses known operators.
const operators = (names: string[]) => names as Operator[];

export const VALUELESS_OPERATORS = operators(definition.valueless);
export const LIST_OPERATORS = operators(definition.lists);
export const EXCLUDING_OPERATORS = operators(definition.excluding);

const OPERATORS_BY_INPUT_TYPE = new Map<string, Operator[]>(
  definition.by_input_type.flatMap((group) =>
    group.input_types.map(
      (inputType) => [inputType, operators(group.operators)] as const
    )
  )
);

// The input types of the questions that jumps can use, and pages: always, or
// only with advanced survey logic.
export const JUMP_SOURCES: { always: string[]; advanced: string[] } =
  definition.jump_sources;

// The operators a condition may use with a question of this input type as its
// source, as the form builder offers them, in its order.
export const operatorsFor = (inputType: string): Operator[] =>
  OPERATORS_BY_INPUT_TYPE.get(inputType) ??
  operators(definition.other_input_types);
