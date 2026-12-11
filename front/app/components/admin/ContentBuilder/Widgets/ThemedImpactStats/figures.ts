import { MessageDescriptor } from 'react-intl';
import { Multiloc } from 'typings';

import { IImpactStatsAttributes } from 'api/impact_stats/types';

import messages from './messages';
import { Metric, Stat } from './types';

// Each figure an admin can tick, with the label a stat gets by default, in the order the
// settings list them and the widget draws them. A Record, so a figure added to the type but
// not here does not compile.
export const FIGURE_LABELS: Record<Metric, MessageDescriptor> = {
  participants: messages.participants,
  ideas: messages.ideas,
  survey_responses: messages.surveyResponses,
  comments: messages.comments,
  online_votes: messages.onlineVotes,
  offline_votes: messages.offlineVotes,
  events_held: messages.eventsHeld,
  event_registrations: messages.eventRegistrations,
  projects_open: messages.projectsOpen,
  projects_finished: messages.projectsFinished,
  inputs_accepted: messages.inputsAccepted,
  inputs_with_official_response: messages.inputsWithOfficialResponse,
};

export const METRICS = Object.keys(FIGURE_LABELS).filter(
  (key): key is Metric => key in FIGURE_LABELS
);

// The sub-line a stat gets when its figure is ticked. Figures with none start without one.
export const DEFAULT_SUBLINES: Partial<Record<Metric, MessageDescriptor>> = {
  participants: messages.defaultSublineParticipants,
  ideas: messages.defaultSublineIdeas,
  comments: messages.defaultSublineComments,
  events_held: messages.defaultSublineEventsHeld,
  projects_open: messages.defaultSublineProjectsOpen,
  inputs_accepted: messages.defaultSublineInputsAccepted,
};

// A newly ticked figure, with its label and default sub-line in every language.
export const defaultStat = (
  figure: Metric,
  toMultiloc: (message: MessageDescriptor) => Multiloc
): Stat => {
  const subline = DEFAULT_SUBLINES[figure];
  return {
    figure,
    labelMultiloc: toMultiloc(FIGURE_LABELS[figure]),
    sublineMultiloc: subline && toMultiloc(subline),
  };
};

// The settings keep between two and four ticked, as the design does: fewer looks empty, and
// more would squeeze the cards too narrow.
export const MIN_STATS = 2;
export const MAX_STATS = 4;

const isMetric = (value: unknown): value is Metric =>
  typeof value === 'string' &&
  Object.prototype.hasOwnProperty.call(FIGURE_LABELS, value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isMultiloc = (value: unknown): value is Multiloc =>
  isRecord(value) &&
  Object.values(value).every((text) => typeof text === 'string');

export const optionalMultiloc = (value: unknown) =>
  isMultiloc(value) ? value : undefined;

// Layouts can be written by the MCP server or by hand, so a stat is checked before it is
// drawn. One that is not a stat is skipped rather than breaking the page.
export const toStat = (value: unknown): Stat | null =>
  isRecord(value) && isMetric(value.figure)
    ? {
        figure: value.figure,
        labelMultiloc: optionalMultiloc(value.labelMultiloc),
        sublineMultiloc: optionalMultiloc(value.sublineMultiloc),
      }
    : null;

// Each figure once, in the list's order, at most MAX_STATS.
export const toStats = (value: unknown): Stat[] => {
  if (!Array.isArray(value)) return [];

  const stats = value.map(toStat).filter((stat): stat is Stat => stat !== null);
  return METRICS.flatMap((metric) => {
    const stat = stats.find(({ figure }) => figure === metric);
    return stat ? [stat] : [];
  }).slice(0, MAX_STATS);
};

// A status no input has is left out of the answer.
export const liveValue = (figure: Metric, figures: IImpactStatsAttributes) =>
  figure === 'inputs_accepted'
    ? figures.inputs_by_status.accepted ?? 0
    : figures[figure];
