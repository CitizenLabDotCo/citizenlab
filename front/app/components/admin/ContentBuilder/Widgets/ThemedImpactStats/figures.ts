import { MessageDescriptor } from 'react-intl';
import { Multiloc } from 'typings';

import {
  IImpactStatsAttributes,
  ImpactStatsScope,
} from 'api/impact_stats/types';

import { WidgetPageScope } from '../../useWidgetPageScope';

import messages from './messages';
import { LiveFigure, LiveStat, ScopeType, Stat, StatusCode } from './types';

// Every figure the endpoint counts, with the label a stat gets by default. A Record, so a
// figure added to the type but not here does not compile.
export const FIGURE_LABELS: Record<LiveFigure, MessageDescriptor> = {
  participants: messages.participants,
  ideas: messages.ideas,
  proposals: messages.proposals,
  survey_responses: messages.surveyResponses,
  comments: messages.comments,
  online_votes: messages.onlineVotes,
  offline_votes: messages.offlineVotes,
  events_held: messages.eventsHeld,
  event_registrations: messages.eventRegistrations,
  projects_open: messages.projectsOpen,
  projects_finished: messages.projectsFinished,
  inputs_with_official_response: messages.inputsWithOfficialResponse,
  inputs_by_status: messages.inputsWithStatus,
};

export const LIVE_FIGURES = Object.keys(FIGURE_LABELS).filter(
  (key): key is LiveFigure => key in FIGURE_LABELS
);

const STATUS_CODES: Record<StatusCode, true> = {
  proposed: true,
  viewed: true,
  under_consideration: true,
  accepted: true,
  rejected: true,
  implemented: true,
  threshold_reached: true,
  expired: true,
  answered: true,
  ineligible: true,
};

export const isStatusCode = (value: unknown): value is StatusCode =>
  typeof value === 'string' &&
  Object.prototype.hasOwnProperty.call(STATUS_CODES, value);

const isLiveFigure = (value: unknown): value is LiveFigure =>
  typeof value === 'string' &&
  Object.prototype.hasOwnProperty.call(FIGURE_LABELS, value);

// One project is either open or finished, so counting projects says nothing about it.
const PROJECT_COUNTS: LiveFigure[] = ['projects_open', 'projects_finished'];

export const isOfferedFor = (figure: LiveFigure, scopeType: ScopeType) =>
  scopeType !== 'project' || !PROJECT_COUNTS.includes(figure);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isMultiloc = (value: unknown): value is Multiloc =>
  isRecord(value) &&
  Object.values(value).every((text) => typeof text === 'string');

const optionalMultiloc = (value: unknown) =>
  isMultiloc(value) ? value : undefined;

// Layouts can be written by the MCP server or by hand, so a stat is checked before it is
// drawn. One that is not a stat is skipped rather than breaking the page.
export const toStat = (value: unknown): Stat | null => {
  if (!isRecord(value) || typeof value.id !== 'string') return null;

  const texts = {
    id: value.id,
    labelMultiloc: optionalMultiloc(value.labelMultiloc),
    sublineMultiloc: optionalMultiloc(value.sublineMultiloc),
    suffix: typeof value.suffix === 'string' ? value.suffix : undefined,
  };

  if (value.source === 'typed') {
    return typeof value.value === 'number' && Number.isFinite(value.value)
      ? { ...texts, source: 'typed', value: value.value }
      : null;
  }
  if (value.source !== 'live' || !isLiveFigure(value.figure)) return null;
  if (value.figure === 'inputs_by_status') {
    return isStatusCode(value.statusCode)
      ? {
          ...texts,
          source: 'live',
          figure: 'inputs_by_status',
          statusCode: value.statusCode,
        }
      : null;
  }
  return { ...texts, source: 'live', figure: value.figure };
};

export const MAX_STATS = 4;

// The settings find a stat by its id, so of two with one id only the first is kept, or an
// edit would change both. More than MAX_STATS would squeeze the cards too narrow.
export const toStats = (value: unknown): Stat[] => {
  if (!Array.isArray(value)) return [];

  const stats = value.map(toStat).filter((stat): stat is Stat => stat !== null);
  return stats
    .filter(
      (stat, index) =>
        stats.findIndex((other) => other.id === stat.id) === index
    )
    .slice(0, MAX_STATS);
};

export type ResolvedScope =
  | { status: 'ready'; scope: ImpactStatsScope }
  | { status: 'loading' }
  // A project, folder or space was chosen as the kind of scope, but not which one.
  | { status: 'unpicked' };

// A project's or folder's own pages always count that project or folder.
export const resolveScope = (
  pageScope: WidgetPageScope,
  scopeType: ScopeType = 'platform',
  scopeId?: string
): ResolvedScope => {
  if (pageScope.type === 'loading') return { status: 'loading' };
  if (pageScope.type === 'project' || pageScope.type === 'folder') {
    return {
      status: 'ready',
      scope: { scope_type: pageScope.type, scope_id: pageScope.id },
    };
  }
  if (scopeType === 'platform') {
    return { status: 'ready', scope: { scope_type: 'platform' } };
  }
  if (!scopeId) return { status: 'unpicked' };
  return {
    status: 'ready',
    scope: { scope_type: scopeType, scope_id: scopeId },
  };
};

// A status no input has is left out of the answer.
export const liveValue = (stat: LiveStat, figures: IImpactStatsAttributes) =>
  stat.figure === 'inputs_by_status'
    ? figures.inputs_by_status[stat.statusCode] ?? 0
    : figures[stat.figure];
