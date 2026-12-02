import { TagSuggestionGroup } from 'api/tag_suggestion_runs/types';

import {
  groupState,
  initialSelection,
  keptCount,
  keptGroups,
  labelGroups,
  toggleGroup,
  toggleInput,
} from './selection';

const parking: TagSuggestionGroup = {
  topic_id: 'parking',
  input_ids: ['a', 'b'],
};
const cycling: TagSuggestionGroup = { name: 'Cycling', input_ids: ['b', 'c'] };
const groups = [parking, cycling];

describe('tag suggestion selection', () => {
  it('names existing tags and new ones apart', () => {
    expect(labelGroups(groups, new Map([['parking', 'Parking']]))).toEqual({
      existing: [{ group: parking, label: 'Parking' }],
      new: [{ group: cycling, label: 'Cycling' }],
    });
  });

  it('leaves out a tag deleted since the run', () => {
    expect(labelGroups(groups, new Map()).existing).toEqual([]);
  });

  it('keeps every suggestion at first', () => {
    const selection = initialSelection(groups);

    expect(groupState(selection, parking)).toBe('all');
    expect(groupState(selection, cycling)).toBe('all');
    expect(keptCount(selection)).toBe(4);
    expect(keptGroups(groups, selection)).toEqual(groups);
  });

  it('unticks one input of one tag only', () => {
    const selection = toggleInput(
      initialSelection(groups),
      cycling,
      'b',
      false
    );

    expect(groupState(selection, cycling)).toBe('some');
    // The same input stays kept for the other tag.
    expect(groupState(selection, parking)).toBe('all');
    expect(keptGroups(groups, selection)).toEqual([
      parking,
      { name: 'Cycling', input_ids: ['c'] },
    ]);
  });

  it('leaves out a tag with no kept inputs', () => {
    const selection = toggleGroup(initialSelection(groups), parking, false);

    expect(groupState(selection, parking)).toBe('none');
    expect(keptCount(selection)).toBe(2);
    expect(keptGroups(groups, selection)).toEqual([cycling]);
  });

  it('ticks a whole tag again', () => {
    const unticked = toggleInput(initialSelection(groups), parking, 'a', false);
    const selection = toggleGroup(unticked, parking, true);

    expect(groupState(selection, parking)).toBe('all');
    expect(keptGroups(groups, selection)).toEqual(groups);
  });

  it('ticks an input again', () => {
    const unticked = toggleGroup(initialSelection(groups), cycling, false);
    const selection = toggleInput(unticked, cycling, 'c', true);

    expect(keptGroups(groups, selection)).toEqual([
      parking,
      { name: 'Cycling', input_ids: ['c'] },
    ]);
  });
});
