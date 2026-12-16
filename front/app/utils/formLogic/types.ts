// Logic in the format the backend stores and serves (back/lib/form_logic): each field carries
// its own logic, keyed by custom field id. See survey_walker.rb for the semantics.

export type Operator =
  | 'present'
  | 'absent'
  | 'eq'
  | 'one_of'
  | 'none_of'
  | 'contains_any'
  | 'contains_all'
  | 'contains_other_than'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte';

// A condition on a matrix names one of its statements and checks that statement's answer.
export type Leaf = {
  field: string;
  statement?: string;
  op: Operator;
  value?: unknown;
};

export type Condition =
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition }
  | Leaf;

// A page id, or 'end'.
export type PageTarget = string;

export type Jump = { when: Condition; goto: PageTarget };

// A page has jumps, a next page and display; a question can have display and required_if.
export interface FieldLogic {
  jumps?: Jump[];
  next?: PageTarget | null;
  display?: Condition;
  required_if?: Condition;
}

// The attributes of a custom field the walker needs.
export interface FormField {
  id: string;
  input_type: string;
  key?: string | null;
  required?: unknown;
  enabled?: unknown;
  options?: { id?: string; key?: string }[];
  matrix_statements?: { id: string; key: string }[];
  logic?: FieldLogic | null;
}

// Answers keyed by question id.
export type Answers = Record<string, unknown>;

export interface Walk {
  path: string[];
  visibleIds: string[];
  requiredIds: string[];
  answers: Answers;
}
