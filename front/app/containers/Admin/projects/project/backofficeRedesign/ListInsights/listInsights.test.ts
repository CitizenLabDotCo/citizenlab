import { FilterCategory } from '../InputManager/FilterMenu/useFilterCategories';
import { publishedSince } from '../InputManager/inputDate';
import { ManagerFilters } from '../InputManager/useManagerParams';

import {
  activeFilterLabels,
  hasListFilters,
  listFilterSearch,
  listSearch,
  responseResultsFilters,
} from './listInsights';

const NO_FILTERS: ManagerFilters = {
  statuses: [],
  assignees: [],
  topics: [],
  autoTags: [],
  channels: [],
  gender: [],
  domicile: [],
  phase: 'phase-1',
  ids: [],
};

const category = (overrides: Partial<FilterCategory>): FilterCategory => ({
  key: 'tags',
  label: 'Tag',
  icon: 'tag-16',
  options: [
    { value: 'safety', label: 'Safety' },
    { value: 'parks', label: 'Parks' },
    { value: 'traffic', label: 'Traffic' },
  ],
  selected: [],
  multiple: true,
  isActive: false,
  toggle: jest.fn(),
  clear: jest.fn(),
  ...overrides,
});

describe('listSearch', () => {
  it('has only the given params, and keeps the redesign preview', () => {
    expect(
      listSearch('?status=s1&project_backoffice_redesign=', {
        selected_idea_id: 'idea-1',
      })
    ).toBe('?selected_idea_id=idea-1&project_backoffice_redesign=');
  });

  it('is empty without params', () => {
    expect(listSearch('?status=s1', {})).toBe('');
  });
});

describe('listFilterSearch', () => {
  it('keeps the filters and leaves out the page, sort and open input', () => {
    expect(
      listFilterSearch(
        '?channel=paper&topics=safety&search=bench&page=3&sort=new&selected_idea_id=idea-1&project_backoffice_redesign='
      )
    ).toEqual(
      '?channel=paper&topics=safety&search=bench&project_backoffice_redesign='
    );
  });

  it('is empty when only the list view params are set', () => {
    expect(listFilterSearch('?page=2&sort=new')).toEqual('');
  });
});

describe('hasListFilters', () => {
  it('is false for the phase list without filters', () => {
    expect(hasListFilters(NO_FILTERS, undefined, 'phase-1')).toBe(false);
  });

  it.each<[string, Partial<ManagerFilters>, string | undefined]>([
    ['a status', { statuses: ['proposed'] }, undefined],
    ['a reply filter', { reply: 'awaiting' }, undefined],
    ['an auto tag', { autoTags: ['cycling'] }, undefined],
    ['an input date', { inputDate: 'last_7_days' }, undefined],
    [
      'a number of reactions',
      { reactions: { comparison: 'above', count: 2 } },
      undefined,
    ],
    [
      'a number of comments',
      { comments: { comparison: 'below', count: 2 } },
      undefined,
    ],
    ['a gender', { gender: ['female'] }, undefined],
    ['a place of residence', { domicile: ['outside'] }, undefined],
    ['a year of birth', { birthyear: { to: 1980 } }, undefined],
    ['all phases', { phase: undefined }, undefined],
    ['a search', {}, 'bench'],
  ])('is true for %s', (_name, filters, searchTerm) => {
    expect(
      hasListFilters({ ...NO_FILTERS, ...filters }, searchTerm, 'phase-1')
    ).toBe(true);
  });
});

describe('responseResultsFilters', () => {
  it('is undefined when the list is not filtered', () => {
    expect(responseResultsFilters(NO_FILTERS, undefined)).toBeUndefined();
  });

  it('maps every filter of the response list to the results parameters', () => {
    expect(
      responseResultsFilters(
        {
          ...NO_FILTERS,
          channels: ['paper', 'phone'],
          autoTags: ['parks'],
          likelySpam: true,
          ids: ['response-1'],
        },
        'bench'
      )
    ).toEqual({
      search: 'bench',
      channels: ['paper', 'phone'],
      auto_tags: ['parks'],
      likely_spam: true,
      published_at_from: undefined,
      ideas: ['response-1'],
    });
  });

  it('carries the input date as the start of its stretch of time', () => {
    const filters = responseResultsFilters(
      { ...NO_FILTERS, inputDate: 'last_30_days' },
      undefined
    );

    expect(filters?.published_at_from).toEqual(publishedSince('last_30_days'));
  });

  it('leaves out the filters that are not set', () => {
    expect(
      responseResultsFilters({ ...NO_FILTERS, channels: ['paper'] }, undefined)
    ).toEqual({
      search: undefined,
      channels: ['paper'],
      auto_tags: undefined,
      likely_spam: undefined,
      published_at_from: undefined,
      ideas: undefined,
    });
  });
});

describe('activeFilterLabels', () => {
  it('names each active filter with its chosen options', () => {
    expect(
      activeFilterLabels([
        category({ isActive: true, selected: ['safety', 'parks'] }),
        category({ key: 'channel', label: 'Channel', isActive: false }),
      ])
    ).toEqual(['Tag: Safety, Parks']);
  });

  it('names an on/off filter by its label alone', () => {
    expect(
      activeFilterLabels([
        category({
          key: 'recent',
          label: 'Likely spam',
          options: [{ value: 'flagged', label: 'Likely spam' }],
          selected: ['flagged'],
          isToggle: true,
          isActive: true,
        }),
        category({
          key: 'flags',
          label: 'Content warnings',
          options: [{ value: 'flagged', label: 'Content warnings' }],
          selected: ['flagged'],
          isActive: true,
        }),
      ])
    ).toEqual(['Likely spam', 'Content warnings']);
  });
});
