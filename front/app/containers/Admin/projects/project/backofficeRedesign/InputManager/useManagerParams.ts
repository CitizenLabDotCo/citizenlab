import { useCallback, useMemo } from 'react';

import {
  IdeaAuthorParameters,
  IdeaChannel,
  ideaSortValues,
  IIdeaQueryParameters,
  Sort,
} from 'api/ideas/types';

import { updateSearchParams } from 'utils/cl-router/updateSearchParams';
import { useSearch } from 'utils/router';

import {
  AuthorFilters,
  authorParams,
  birthyearRangeParams,
  enabledAuthorFilters,
  hasAuthorFilters,
  parseBirthyearRange,
} from './authorFilters';
import { isChannel } from './channels';
import {
  countFilterParams,
  countRange,
  CountFilter,
  parseCountFilter,
} from './countFilter';
import {
  InputDatePreset,
  isInputDatePreset,
  publishedSince,
} from './inputDate';
import { recentSince } from './recent';
import useAuthorFields from './useAuthorFields';
import useSelectedIdea from './useSelectedIdea';

export type ReplyFilter = 'awaiting' | 'replied';
export type RecentFilter = 'ideas' | 'comments';

export const isReplyFilter = (value: unknown): value is ReplyFilter =>
  value === 'awaiting' || value === 'replied';

const isRecentFilter = (value: unknown): value is RecentFilter =>
  value === 'ideas' || value === 'comments';

export interface ManagerFilters extends AuthorFilters {
  statuses: string[];
  assignees: string[];
  topics: string[];
  /** Tags of the phase's main analysis. */
  autoTags: string[];
  channels: IdeaChannel[];
  reply?: ReplyFilter;
  /** Only the inputs posted or commented on this week, as the New stats. */
  recent?: RecentFilter;
  contentWarnings?: boolean;
  likelySpam?: boolean;
  /** Only the inputs published in this last stretch of time. */
  inputDate?: InputDatePreset;
  reactions?: CountFilter;
  comments?: CountFilter;
  phase?: string;
  // The inputs an AI answer cites.
  ids: string[];
}

export type SetFilters = (
  changes: Partial<ManagerFilters>,
  options?: { replace?: boolean }
) => void;

type ListParameters = IIdeaQueryParameters<string[]> & IdeaAuthorParameters;

export const DEFAULT_SORT: Sort = 'new';
export const ALL_PHASES = 'all';

// Replacing the filters leaves the search alone: it has its own control.
const NO_REPLACED_FILTERS = {
  status: undefined,
  assignee: undefined,
  topics: undefined,
  auto_tags: undefined,
  channel: undefined,
  feedback_needed: undefined,
  recent: undefined,
  content_warnings: undefined,
  likely_spam: undefined,
  input_date: undefined,
  reactions_above: undefined,
  reactions_below: undefined,
  comments_above: undefined,
  comments_below: undefined,
  gender: undefined,
  domicile: undefined,
  birthyear_from: undefined,
  birthyear_to: undefined,
  phase: undefined,
  ids: undefined,
};

const NO_FILTERS = { ...NO_REPLACED_FILTERS, search: undefined };

const list = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value : value?.split(',') ?? []).filter(Boolean);

const joined = (values: string[]) =>
  values.length > 0 ? values.join(',') : undefined;

const useManagerParams = (phaseId: string, phaseSort: Sort = DEFAULT_SORT) => {
  const search = useSearch({ strict: false });

  const authorFields = useAuthorFields();
  const genderId = authorFields.gender?.id;
  const domicileId = authorFields.domicile?.id;
  const birthyearId = authorFields.birthyear?.id;

  const authorFiltersInUrl: AuthorFilters = useMemo(
    () => ({
      gender: list(search.gender),
      domicile: list(search.domicile),
      birthyear: parseBirthyearRange(
        search.birthyear_from,
        search.birthyear_to
      ),
    }),
    [search]
  );

  // Until the fields are known, the list would come back without the filter.
  const isWaitingForAuthorFields =
    authorFields.isLoading && hasAuthorFilters(authorFiltersInUrl);

  const filters: ManagerFilters = useMemo(
    () => ({
      statuses: list(search.status),
      assignees: list(search.assignee),
      topics: list(search.topics),
      autoTags: list(search.auto_tags),
      channels: list(search.channel).filter(isChannel),
      reply:
        search.feedback_needed === true
          ? 'awaiting'
          : search.feedback_needed === false
          ? 'replied'
          : undefined,
      recent: isRecentFilter(search.recent) ? search.recent : undefined,
      contentWarnings: search.content_warnings === true,
      likelySpam: search.likely_spam === true,
      inputDate: isInputDatePreset(search.input_date)
        ? search.input_date
        : undefined,
      reactions: parseCountFilter(
        search.reactions_above,
        search.reactions_below
      ),
      comments: parseCountFilter(search.comments_above, search.comments_below),
      ...enabledAuthorFilters(
        { gender: genderId, domicile: domicileId, birthyear: birthyearId },
        authorFiltersInUrl
      ),
      phase: search.phase === ALL_PHASES ? undefined : search.phase || phaseId,
      ids: list(search.ids),
    }),
    [search, phaseId, authorFiltersInUrl, genderId, domicileId, birthyearId]
  );

  const defaultSort = filters.phase === phaseId ? phaseSort : DEFAULT_SORT;
  const sort: Sort =
    ideaSortValues.find((value) => value === search.sort) ?? defaultSort;
  const searchTerm = search.search;
  const { selectedIdeaId, setSelectedIdeaId } = useSelectedIdea();

  const queryParameters: ListParameters = useMemo(() => {
    const reactions = countRange(filters.reactions);
    const comments = countRange(filters.comments);

    return {
      idea_status: filters.statuses,
      assignee: filters.assignees,
      input_topics: filters.topics,
      auto_tags: filters.autoTags,
      channels: filters.channels,
      feedback_needed: filters.reply === 'awaiting' || undefined,
      official_feedback: filters.reply === 'replied' || undefined,
      published_after: filters.recent === 'ideas' ? recentSince() : undefined,
      commented_after:
        filters.recent === 'comments' ? recentSince() : undefined,
      content_warnings: filters.contentWarnings || undefined,
      likely_spam: filters.likelySpam || undefined,
      published_at_from: filters.inputDate && publishedSince(filters.inputDate),
      reactions_from: reactions.from,
      reactions_to: reactions.to,
      comments_from: comments.from,
      comments_to: comments.to,
      ...authorParams(
        { gender: genderId, domicile: domicileId, birthyear: birthyearId },
        filters
      ),
      phase: filters.phase,
      ideas: filters.ids.length > 0 ? filters.ids : undefined,
      search: searchTerm,
      sort,
    };
  }, [filters, searchTerm, sort, genderId, domicileId, birthyearId]);

  const setFilters: SetFilters = useCallback(
    (changes, { replace = false } = {}) => {
      const updates: Record<string, string | undefined> = replace
        ? { ...NO_REPLACED_FILTERS }
        : {};

      if ('statuses' in changes) {
        updates.status = joined(changes.statuses ?? []);
      }
      if ('assignees' in changes) {
        updates.assignee = joined(changes.assignees ?? []);
      }
      if ('topics' in changes) updates.topics = joined(changes.topics ?? []);
      if ('autoTags' in changes) {
        updates.auto_tags = joined(changes.autoTags ?? []);
      }
      if ('channels' in changes) {
        updates.channel = joined(changes.channels ?? []);
      }
      if ('reply' in changes) {
        updates.feedback_needed = changes.reply
          ? String(changes.reply === 'awaiting')
          : undefined;
      }
      if ('recent' in changes) updates.recent = changes.recent;
      if ('contentWarnings' in changes) {
        updates.content_warnings = changes.contentWarnings ? 'true' : undefined;
      }
      if ('likelySpam' in changes) {
        updates.likely_spam = changes.likelySpam ? 'true' : undefined;
      }
      if ('inputDate' in changes) updates.input_date = changes.inputDate;
      if ('reactions' in changes) {
        const { above, below } = countFilterParams(changes.reactions);
        updates.reactions_above = above;
        updates.reactions_below = below;
      }
      if ('comments' in changes) {
        const { above, below } = countFilterParams(changes.comments);
        updates.comments_above = above;
        updates.comments_below = below;
      }
      if ('gender' in changes) updates.gender = joined(changes.gender ?? []);
      if ('domicile' in changes) {
        updates.domicile = joined(changes.domicile ?? []);
      }
      if ('birthyear' in changes) {
        const { from, to } = birthyearRangeParams(changes.birthyear);
        updates.birthyear_from = from;
        updates.birthyear_to = to;
      }
      if ('ids' in changes) updates.ids = joined(changes.ids ?? []);
      if ('phase' in changes) {
        updates.phase =
          changes.phase === undefined
            ? ALL_PHASES
            : changes.phase === phaseId
            ? undefined
            : changes.phase;
      }

      updateSearchParams(updates);
    },
    [phaseId]
  );

  const clearFilters = useCallback(() => {
    updateSearchParams(NO_FILTERS);
  }, []);

  // Lists only these inputs, wherever they are in the project.
  const showOnly = useCallback((ids: string[]) => {
    updateSearchParams({ ...NO_FILTERS, ids: joined(ids), phase: ALL_PHASES });
  }, []);

  const setSort = useCallback(
    (sort: Sort) => {
      updateSearchParams({ sort: sort === defaultSort ? undefined : sort });
    },
    [defaultSort]
  );

  const setSearchTerm = useCallback((term: string | null) => {
    updateSearchParams({ search: term || undefined });
  }, []);

  return {
    filters,
    queryParameters,
    isWaitingForAuthorFields,
    sort,
    searchTerm,
    selectedIdeaId,
    setFilters,
    clearFilters,
    showOnly,
    setSort,
    setSearchTerm,
    setSelectedIdeaId,
  };
};

export default useManagerParams;
