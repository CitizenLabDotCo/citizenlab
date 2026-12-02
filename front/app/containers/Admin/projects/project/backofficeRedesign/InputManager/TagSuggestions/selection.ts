import { TagSuggestionGroup } from 'api/tag_suggestion_runs/types';

// The inputs kept for each suggested tag, by group key.
export type Selection = Map<string, Set<string>>;

export type GroupState = 'all' | 'some' | 'none';

export const groupKey = (group: TagSuggestionGroup) =>
  group.topic_id !== undefined
    ? `topic:${group.topic_id}`
    : `new:${group.name}`;

// Everything AI suggested starts ticked; the manager unticks what is wrong.
export const initialSelection = (groups: TagSuggestionGroup[]): Selection =>
  new Map(groups.map((group) => [groupKey(group), new Set(group.input_ids)]));

export interface LabeledGroup {
  group: TagSuggestionGroup;
  label: string;
}

// Existing tags apart from new ones, each with the name to show. A tag
// deleted since the run started can no longer be applied, so it is left out.
export const labelGroups = (
  groups: TagSuggestionGroup[],
  tagLabels: Map<string, string>
) => {
  const labeled = groups.flatMap((group) => {
    const label =
      group.topic_id !== undefined ? tagLabels.get(group.topic_id) : group.name;
    return label ? [{ group, label }] : [];
  });

  return {
    existing: labeled.filter(({ group }) => group.topic_id !== undefined),
    new: labeled.filter(({ group }) => group.topic_id === undefined),
  };
};

export const groupState = (
  selection: Selection,
  group: TagSuggestionGroup
): GroupState => {
  const kept = selection.get(groupKey(group))?.size ?? 0;
  if (kept === 0) return 'none';
  return kept === group.input_ids.length ? 'all' : 'some';
};

export const isKept = (
  selection: Selection,
  group: TagSuggestionGroup,
  inputId: string
) => !!selection.get(groupKey(group))?.has(inputId);

export const toggleInput = (
  selection: Selection,
  group: TagSuggestionGroup,
  inputId: string,
  isSelected: boolean
): Selection => {
  const key = groupKey(group);
  const kept = new Set(selection.get(key));
  if (isSelected) {
    kept.add(inputId);
  } else {
    kept.delete(inputId);
  }
  return new Map(selection).set(key, kept);
};

export const toggleGroup = (
  selection: Selection,
  group: TagSuggestionGroup,
  isSelected: boolean
): Selection =>
  new Map(selection).set(
    groupKey(group),
    new Set(isSelected ? group.input_ids : [])
  );

// The suggestions to apply: each group with its kept inputs, in the run's order.
export const keptGroups = (
  groups: TagSuggestionGroup[],
  selection: Selection
): TagSuggestionGroup[] =>
  groups
    .map((group) => ({
      ...group,
      input_ids: group.input_ids.filter((id) => isKept(selection, group, id)),
    }))
    .filter((group) => group.input_ids.length > 0);

// How many tags applying would add: one per kept input of each group.
export const keptCount = (selection: Selection) =>
  [...selection.values()].reduce((sum, kept) => sum + kept.size, 0);
