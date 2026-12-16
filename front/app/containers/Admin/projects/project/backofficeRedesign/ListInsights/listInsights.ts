import { IIdeaQueryParameters } from 'api/ideas/types';

import { FilterCategory } from '../InputManager/FilterMenu/useFilterCategories';
import { publishedSince } from '../InputManager/inputDate';
import { ManagerFilters } from '../InputManager/useManagerParams';

// These shape how the list shows its inputs, not which inputs it holds.
const LIST_VIEW_PARAMS = ['page', 'sort', 'selected_idea_id'];

/** The list's search string with only the params Insights takes along. */
export const listFilterSearch = (search: string) => {
  const params = new URLSearchParams(search);
  LIST_VIEW_PARAMS.forEach((key) => params.delete(key));
  const query = params.toString();

  return query ? `?${query}` : '';
};

// Params of the page that any list keeps: the redesign preview.
const KEPT_PARAMS = ['project_backoffice_redesign'];

/** A search string for the list with the given params, and the kept ones. */
export const listSearch = (search: string, params: Record<string, string>) => {
  const current = new URLSearchParams(search);
  const next = new URLSearchParams(params);
  KEPT_PARAMS.forEach((key) => {
    const value = current.get(key);
    if (value !== null) next.set(key, value);
  });
  const query = next.toString();

  return query ? `?${query}` : '';
};

/** Whether any filter narrows the list, the phase filter included. */
export const hasListFilters = (
  filters: ManagerFilters,
  searchTerm: string | undefined,
  phaseId: string
) =>
  !!searchTerm ||
  filters.statuses.length > 0 ||
  filters.assignees.length > 0 ||
  filters.topics.length > 0 ||
  filters.autoTags.length > 0 ||
  filters.channels.length > 0 ||
  !!filters.reply ||
  !!filters.recent ||
  !!filters.contentWarnings ||
  !!filters.likelySpam ||
  !!filters.inputDate ||
  !!filters.reactions ||
  !!filters.comments ||
  filters.gender.length > 0 ||
  filters.domicile.length > 0 ||
  !!filters.birthyear ||
  filters.ids.length > 0 ||
  filters.phase !== phaseId;

/**
 * The survey results parameters for the responses a survey's response list
 * shows. Every filter of that list carries over, as the results endpoint reads
 * them like the list does. Undefined when the list is not filtered.
 */
export const responseResultsFilters = (
  filters: ManagerFilters,
  searchTerm: string | undefined
): IIdeaQueryParameters<string[]> | undefined => {
  const isFiltered =
    !!searchTerm ||
    filters.channels.length > 0 ||
    filters.autoTags.length > 0 ||
    !!filters.likelySpam ||
    !!filters.inputDate ||
    filters.ids.length > 0;

  if (!isFiltered) return undefined;

  return {
    search: searchTerm,
    channels: filters.channels.length > 0 ? filters.channels : undefined,
    auto_tags: filters.autoTags.length > 0 ? filters.autoTags : undefined,
    likely_spam: filters.likelySpam || undefined,
    published_at_from: filters.inputDate && publishedSince(filters.inputDate),
    ideas: filters.ids.length > 0 ? filters.ids : undefined,
  };
};

/** Each active filter as text, e.g. "Tag: Safety, Parks" or "Likely spam". */
export const activeFilterLabels = (categories: FilterCategory[]) =>
  categories
    .filter((category) => category.isActive)
    .map((category) => {
      if (category.isToggle) return category.label;

      const values = category.options
        .filter((option) => category.selected.includes(option.value))
        .map((option) => option.label)
        .join(', ');

      // An on/off filter can name its one option after itself.
      return values === category.label
        ? category.label
        : `${category.label}: ${values}`;
    });
