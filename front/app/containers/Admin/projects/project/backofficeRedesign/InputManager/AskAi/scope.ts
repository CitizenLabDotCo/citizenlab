import { IIdeaQueryParameters } from 'api/ideas/types';

type Filters = IIdeaQueryParameters<string | string[]>;

// What AI reads for the next question: the ticked rows, the list as it is
// filtered, or every input of the phase. Ticked rows are the scope as soon
// as they are ticked. Without them, a chat keeps reading the inputs of its
// last question until another scope is picked.
export type Scope = 'selected' | 'list' | 'all';
export type NextScope = Scope | 'chat';

// A scope picked in the chip, with the rows that were ticked at the time.
export interface PickedScope {
  scope: Scope;
  selectedIds: string[];
}

export interface ScopeSources {
  // The parameters the list is shown with.
  listFilters: Filters;
  // The parameters that list every input of the phase.
  allFilters: Filters;
  selectedIds: string[];
}

const isSameSelection = (a: string[], b: string[]) => {
  const ids = new Set(a);
  return a.length === b.length && b.every((id) => ids.has(id));
};

/**
 * The scope of the next question: the one picked, until other rows are
 * ticked; else the ticked rows, the chat's inputs or the list.
 */
export const nextScope = (
  picked: PickedScope | null,
  hasQuestions: boolean,
  selectedIds: string[]
): NextScope => {
  if (picked && isSameSelection(picked.selectedIds, selectedIds)) {
    return picked.scope;
  }
  if (selectedIds.length > 0) return 'selected';
  return hasQuestions ? 'chat' : 'list';
};

/** The filters to send with the next question. None keeps the chat's inputs. */
export const scopeFilters = (
  scope: NextScope,
  { listFilters, allFilters, selectedIds }: ScopeSources
): Filters | undefined => {
  switch (scope) {
    case 'chat':
      return undefined;
    case 'all':
      return allFilters;
    case 'selected':
      return { ...listFilters, ideas: selectedIds };
    case 'list':
      return listFilters;
  }
};
