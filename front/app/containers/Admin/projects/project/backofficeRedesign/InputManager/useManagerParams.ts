import { useCallback, useMemo } from 'react';

import {
  IdeaChannel,
  IdeaSentiment,
  ideaSortValues,
  IIdeaQueryParameters,
  Sort,
} from 'api/ideas/types';

import { updateSearchParams } from 'utils/cl-router/updateSearchParams';
import { useSearch } from 'utils/router';

import { isSentiment } from './aiAttributes';
import { isChannel } from './channels';
import { recentSince } from './recent';

export type ReplyFilter = 'awaiting' | 'replied';
export type RecentFilter = 'ideas' | 'comments';

export const isReplyFilter = (value: unknown): value is ReplyFilter =>
  value === 'awaiting' || value === 'replied';

const isRecentFilter = (value: unknown): value is RecentFilter =>
  value === 'ideas' || value === 'comments';

export interface ManagerFilters {
  statuses: string[];
  assignees: string[];
  /** Tags set by anyone, as the Tags card filters. */
  topics: string[];
  /** Tags set by a resident or a manager. */
  tags: string[];
  /** Tags set by AI. */
  autoTags: string[];
  /** Only inputs without tags. */
  untagged?: boolean;
  channels: IdeaChannel[];
  /** What Auto-tag found out about the inputs. */
  sentiments: IdeaSentiment[];
  languages: string[];
  controversial?: boolean;
  reply?: ReplyFilter;
  /** Only the inputs posted or commented on this week, as the New stats. */
  recent?: RecentFilter;
  contentWarnings?: boolean;
  likelySpam?: boolean;
  /** A survey's responses in the bin, instead of the others. */
  deleted?: boolean;
  phase?: string;
  // The inputs an AI answer cites.
  ids: string[];
}

export type SetFilters = (
  changes: Partial<ManagerFilters>,
  options?: { replace?: boolean }
) => void;

export const DEFAULT_SORT: Sort = 'new';
export const ALL_PHASES = 'all';

// Replacing the filters leaves the search alone: it has its own control.
const NO_REPLACED_FILTERS = {
  status: undefined,
  assignee: undefined,
  topics: undefined,
  untagged: undefined,
  tags: undefined,
  auto_tags: undefined,
  channel: undefined,
  sentiment: undefined,
  language: undefined,
  controversial: undefined,
  feedback_needed: undefined,
  recent: undefined,
  content_warnings: undefined,
  likely_spam: undefined,
  deleted: undefined,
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

  const filters: ManagerFilters = useMemo(
    () => ({
      statuses: list(search.status),
      assignees: list(search.assignee),
      topics: list(search.topics),
      tags: list(search.tags),
      autoTags: list(search.auto_tags),
      untagged: search.untagged === true,
      channels: list(search.channel).filter(isChannel),
      sentiments: list(search.sentiment).filter(isSentiment),
      languages: list(search.language),
      controversial: search.controversial === true,
      reply:
        search.feedback_needed === true
          ? 'awaiting'
          : search.feedback_needed === false
          ? 'replied'
          : undefined,
      recent: isRecentFilter(search.recent) ? search.recent : undefined,
      contentWarnings: search.content_warnings === true,
      likelySpam: search.likely_spam === true,
      deleted: search.deleted === true,
      phase: search.phase === ALL_PHASES ? undefined : search.phase || phaseId,
      ids: list(search.ids),
    }),
    [search, phaseId]
  );

  const defaultSort = filters.phase === phaseId ? phaseSort : DEFAULT_SORT;
  const sort: Sort =
    ideaSortValues.find((value) => value === search.sort) ?? defaultSort;
  const searchTerm = search.search;
  const selectedIdeaId = search.selected_idea_id;

  const queryParameters: IIdeaQueryParameters<string[]> = useMemo(
    () => ({
      idea_status: filters.statuses,
      assignee: filters.assignees,
      input_topics: filters.topics,
      input_topics_by_people: filters.tags,
      input_topics_by_ai: filters.autoTags,
      without_input_topics: filters.untagged || undefined,
      channels: filters.channels,
      sentiments: filters.sentiments,
      languages: filters.languages,
      controversial: filters.controversial || undefined,
      feedback_needed: filters.reply === 'awaiting' || undefined,
      official_feedback: filters.reply === 'replied' || undefined,
      published_after: filters.recent === 'ideas' ? recentSince() : undefined,
      commented_after:
        filters.recent === 'comments' ? recentSince() : undefined,
      content_warnings: filters.contentWarnings || undefined,
      likely_spam: filters.likelySpam || undefined,
      phase: filters.phase,
      ideas: filters.ids.length > 0 ? filters.ids : undefined,
      search: searchTerm,
      sort,
    }),
    [filters, searchTerm, sort]
  );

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
      if ('tags' in changes) updates.tags = joined(changes.tags ?? []);
      if ('autoTags' in changes) {
        updates.auto_tags = joined(changes.autoTags ?? []);
      }
      if ('untagged' in changes) {
        updates.untagged = changes.untagged ? 'true' : undefined;
      }
      if ('channels' in changes) {
        updates.channel = joined(changes.channels ?? []);
      }
      if ('sentiments' in changes) {
        updates.sentiment = joined(changes.sentiments ?? []);
      }
      if ('languages' in changes) {
        updates.language = joined(changes.languages ?? []);
      }
      if ('controversial' in changes) {
        updates.controversial = changes.controversial ? 'true' : undefined;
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
      if ('deleted' in changes) {
        updates.deleted = changes.deleted ? 'true' : undefined;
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

  const setSelectedIdeaId = useCallback((ideaId: string | undefined) => {
    updateSearchParams({ selected_idea_id: ideaId });
  }, []);

  return {
    filters,
    queryParameters,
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
