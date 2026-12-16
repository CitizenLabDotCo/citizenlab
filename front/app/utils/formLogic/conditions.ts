import { Condition, Group, Match } from './types';

// A rule has up to this many conditions, in the builder and on save
// (IdeaCustomFields::UpdateAllService::MAX_CONDITIONS).
export const MAX_CONDITIONS = 20;

const MATCHES: string[] = ['all', 'any'];
const CONDITION_KEYS = ['field', 'statement', 'op', 'value'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// Whether the value is a group: `all` or `any` with a list, and nothing else.
export const isGroup = (value: unknown): value is Group => {
  if (!isRecord(value)) return false;
  const keys = Object.keys(value);
  return (
    keys.length === 1 &&
    MATCHES.includes(keys[0]) &&
    Array.isArray(value[keys[0]])
  );
};

// Whether the value has the shape of a single condition.
export const isCondition = (value: unknown): value is Condition =>
  isRecord(value) &&
  'field' in value &&
  Object.keys(value).every((key) => CONDITION_KEYS.includes(key));

export const matchOf = (group: Group): Match =>
  'any' in group ? 'any' : 'all';

export const conditionsOf = (group: Group): Condition[] =>
  'any' in group ? group.any : group.all;

export const groupOf = (match: Match, conditions: Condition[]): Group =>
  match === 'any' ? { any: conditions } : { all: conditions };

// The rule's condition when it has only one, as the per-question rules of the
// form builder without advanced survey logic show it.
export const singleCondition = (group: Group): Condition | undefined => {
  const conditions = conditionsOf(group);
  return conditions.length === 1 ? conditions[0] : undefined;
};

// Whether the rule depends on this question and on no other.
export const usesOnly = (group: Group, questionId: string) => {
  const fields = conditionsOf(group).map((condition) => condition.field);
  return fields.length > 0 && fields.every((id) => id === questionId);
};
