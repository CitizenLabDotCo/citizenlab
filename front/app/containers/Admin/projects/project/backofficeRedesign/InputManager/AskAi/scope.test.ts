import { nextScope, scopeFilters, ScopeSources } from './scope';

const sources: ScopeSources = {
  listFilters: { projects: ['p'], phase: 'ph', search: 'trees' },
  allFilters: { projects: ['p'], phase: 'ph' },
  selectedIds: ['a', 'b'],
};

describe('nextScope', () => {
  it('reads the list in a new chat and the chat inputs in a follow-up', () => {
    expect(nextScope(null, false)).toBe('list');
    expect(nextScope(null, true)).toBe('chat');
  });

  it('reads the scope the manager picked, in a new chat or a follow-up', () => {
    expect(nextScope('all', false)).toBe('all');
    expect(nextScope('selected', true)).toBe('selected');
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
