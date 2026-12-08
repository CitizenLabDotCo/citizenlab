import { nextScope, PickedScope, scopeFilters, ScopeSources } from './scope';

const sources: ScopeSources = {
  listFilters: { projects: ['p'], phase: 'ph', search: 'trees' },
  allFilters: { projects: ['p'], phase: 'ph' },
  selectedIds: ['a', 'b'],
};

describe('nextScope', () => {
  it('reads the list in a new chat and the chat inputs in a follow-up', () => {
    expect(nextScope(null, false, [])).toBe('list');
    expect(nextScope(null, true, [])).toBe('chat');
  });

  it('reads the ticked rows as soon as rows are ticked', () => {
    expect(nextScope(null, false, ['a'])).toBe('selected');
    expect(nextScope(null, true, ['a', 'b'])).toBe('selected');
  });

  it('goes back to the list or the chat inputs when every row is unticked', () => {
    const picked: PickedScope = { scope: 'selected', selectedIds: ['a'] };
    expect(nextScope(picked, false, [])).toBe('list');
    expect(nextScope(picked, true, [])).toBe('chat');
  });

  it('reads the scope the manager picked, in a new chat or a follow-up', () => {
    expect(nextScope({ scope: 'all', selectedIds: [] }, false, [])).toBe('all');
    expect(
      nextScope({ scope: 'list', selectedIds: ['a', 'b'] }, true, ['b', 'a'])
    ).toBe('list');
  });

  it('lets newly ticked rows win over a scope picked before', () => {
    expect(nextScope({ scope: 'all', selectedIds: [] }, false, ['a'])).toBe(
      'selected'
    );
    expect(
      nextScope({ scope: 'list', selectedIds: ['a'] }, true, ['a', 'b'])
    ).toBe('selected');
  });
});

describe('scopeFilters', () => {
  it('sends no filters to keep the chat inputs', () => {
    expect(scopeFilters('chat', sources)).toBeUndefined();
  });

  it('sends the list filters, the phase filters or the ticked rows', () => {
    expect(scopeFilters('list', sources)).toEqual(sources.listFilters);
    expect(scopeFilters('all', sources)).toEqual(sources.allFilters);
    expect(scopeFilters('selected', sources)).toEqual({
      ...sources.listFilters,
      ideas: ['a', 'b'],
    });
  });
});
