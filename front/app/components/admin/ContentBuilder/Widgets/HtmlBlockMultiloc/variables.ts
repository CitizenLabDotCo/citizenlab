import {
  IImpactStatsAttributes,
  ImpactStatsCount,
} from 'api/impact_stats/types';

export type Variable = ImpactStatsCount | 'inputs_accepted';

// The Impact stats figures an admin can show in an HTML block, as {{gv:<name>}}. A Record,
// so a count added to the endpoint's type but not here does not compile.
const VARIABLES: Record<Variable, (figures: IImpactStatsAttributes) => number> =
  {
    participants: (figures) => figures.participants,
    ideas: (figures) => figures.ideas,
    proposals: (figures) => figures.proposals,
    survey_responses: (figures) => figures.survey_responses,
    comments: (figures) => figures.comments,
    online_votes: (figures) => figures.online_votes,
    offline_votes: (figures) => figures.offline_votes,
    events_held: (figures) => figures.events_held,
    event_registrations: (figures) => figures.event_registrations,
    projects_open: (figures) => figures.projects_open,
    projects_finished: (figures) => figures.projects_finished,
    inputs_with_official_response: (figures) =>
      figures.inputs_with_official_response,
    // A status no input has is left out of the answer.
    inputs_accepted: (figures) => figures.inputs_by_status.accepted ?? 0,
  };

// \s also matches the non-breaking space the sanitiser leaves for &nbsp;.
const VARIABLE = /\{\{\s*gv:([a-z_]+)\s*\}\}/g;

const isVariable = (name: string): name is Variable =>
  Object.prototype.hasOwnProperty.call(VARIABLES, name);

export const VARIABLE_NAMES = Object.keys(VARIABLES).filter(isVariable);

export const hasVariables = (html: string) =>
  Array.from(html.matchAll(VARIABLE)).some(([, name]) => isVariable(name));

// Puts each figure in place of its variable. Without figures (the feature is off, or they
// are loading or failed) a variable shows nothing, so the rest of the block still reads.
// An unknown name is left as typed, so the admin sees the typo.
export const fillVariables = (
  html: string,
  figures: IImpactStatsAttributes | undefined,
  formatNumber: (value: number) => string
) =>
  html.replace(VARIABLE, (variable, name: string) => {
    if (!isVariable(name)) return variable;
    return figures ? formatNumber(VARIABLES[name](figures)) : '';
  });
