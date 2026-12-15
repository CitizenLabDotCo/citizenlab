import { Condition, Leaf } from './types';

// A single condition, not a group.
export const isLeaf = (condition: Condition): condition is Leaf =>
  'field' in condition;

// The questions a condition uses, once for each condition on them.
const conditionFields = (condition: Condition): string[] => {
  if ('all' in condition) return condition.all.flatMap(conditionFields);
  if ('any' in condition) return condition.any.flatMap(conditionFields);
  if ('not' in condition) return conditionFields(condition.not);
  return [condition.field];
};

// Whether the condition depends on this question and on no other.
export const usesOnly = (condition: Condition, questionId: string) => {
  const fields = conditionFields(condition);
  return fields.length > 0 && fields.every((id) => id === questionId);
};
