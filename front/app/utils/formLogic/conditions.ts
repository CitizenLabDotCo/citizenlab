import { Condition, Leaf } from './types';

// A single condition, not a group.
export const isLeaf = (condition: Condition | undefined): condition is Leaf =>
  !!condition && 'field' in condition;

// The single conditions in a condition: just itself for a leaf.
export const leaves = (condition: Condition): Leaf[] => {
  if ('all' in condition) return condition.all.flatMap(leaves);
  if ('any' in condition) return condition.any.flatMap(leaves);
  if ('not' in condition) return leaves(condition.not);
  return [condition];
};

// Whether the condition depends on this question and on no other.
export const usesOnly = (condition: Condition, questionId: string) => {
  const fields = leaves(condition).map((leaf) => leaf.field);
  return fields.length > 0 && fields.every((id) => id === questionId);
};
