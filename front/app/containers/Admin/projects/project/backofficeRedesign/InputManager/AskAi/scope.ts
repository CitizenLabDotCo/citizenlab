import { IIdeaQueryParameters } from 'api/ideas/types';

type Filters = IIdeaQueryParameters<string | string[]>;

// What AI reads for the next question: the ticked rows, the list as it is
// filtered, or every input of the phase. A chat keeps reading the inputs of
// its last question until another scope is picked.
export type Scope = 'selected' | 'list' | 'all';
export type NextScope = Scope | 'chat';

export interface ScopeSources {
  // The parameters the list is shown with.
  listFilters: Filters;
  // The parameters that list every input of the phase.
  allFilters: Filters;
  selectedIds: string[];
}

/** The scope of the next question: the one picked, else the chat's, else the list. */
export const nextScope = (
  picked: Scope | null,
  hasQuestions: boolean
): NextScope => picked ?? (hasQuestions ? 'chat' : 'list');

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
