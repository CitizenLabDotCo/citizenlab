import { isLeaf } from 'utils/formLogic/conditions';
import { Condition, Leaf } from 'utils/formLogic/types';

// A rule is one condition, or all or any of several, up to this many. Saving
// accepts the same (IdeaCustomFields::UpdateAllService::MAX_CONDITIONS).
export const MAX_CONDITIONS = 20;

export type Match = 'all' | 'any';

// The conditions of a rule; undefined for one the modal can't show, such as
// a group in a group.
export const ruleConditions = (condition: Condition): Leaf[] | undefined => {
  if (isLeaf(condition)) return [condition];
  if ('all' in condition) {
    return condition.all.every(isLeaf) ? condition.all : undefined;
  }
  if ('any' in condition) {
    return condition.any.every(isLeaf) ? condition.any : undefined;
  }
  return undefined;
};

export const ruleMatch = (condition: Condition): Match =>
  'any' in condition ? 'any' : 'all';

// A single condition is stored as itself, not as a group of one, as saving
// reads it back.
export const withConditions = (match: Match, conditions: Leaf[]): Condition => {
  if (conditions.length === 1) return conditions[0];
  return match === 'all' ? { all: conditions } : { any: conditions };
};
