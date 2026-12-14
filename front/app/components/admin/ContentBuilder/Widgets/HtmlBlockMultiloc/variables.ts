import {
  IImpactStatsAttributes,
  ImpactStatsCount,
  ImpactStatsScope,
} from 'api/impact_stats/types';

export type Variable = ImpactStatsCount | 'inputs_accepted';

// The Impact stats figures an admin can show in an HTML block. A Record, so a count added to
// the endpoint's type but not here does not compile.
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

// What a variable counts, as written before its figure's name:
// - nothing: the whole platform, {{gv:participants}};
// - "page.": the project or folder whose page the block is on, {{gv:page.participants}};
// - "project:<id>.", "folder:<id>." or "space:<id>.": that one, on any page.
// \s also matches the non-breaking space the sanitiser leaves for &nbsp;.
const VARIABLE =
  /\{\{\s*gv:(?:(page|(?:project|folder|space):[0-9a-f-]{36})\.)?([a-z_]+)\s*\}\}/g;

// The scope as written: 'platform', 'page', or 'project:<id>' and its kin.
export type ScopeRef = string;

const PLATFORM_REF = 'platform';

const isVariable = (name: string): name is Variable =>
  Object.prototype.hasOwnProperty.call(VARIABLES, name);

export const VARIABLE_NAMES = Object.keys(VARIABLES).filter(isVariable);

const toRef = (written: string | undefined): ScopeRef =>
  written ?? PLATFORM_REF;

// The scopes the block's known variables ask for, each once.
export const variableScopeRefs = (html: string): ScopeRef[] => [
  ...new Set(
    Array.from(html.matchAll(VARIABLE))
      .filter(([, , name]) => isVariable(name))
      .map(([, written]) => toRef(written))
  ),
];

export const hasVariables = (html: string) =>
  variableScopeRefs(html).length > 0;

// The scope to ask the endpoint for. A "page." variable on a page that is not a project's
// or a folder's has none, and shows nothing.
export const toImpactStatsScope = (
  ref: ScopeRef,
  pageScope: ImpactStatsScope | undefined
): ImpactStatsScope | undefined => {
  if (ref === PLATFORM_REF) return { scope_type: 'platform' };
  if (ref === 'page') return pageScope;

  const [type, id] = ref.split(':');
  if (type === 'project' || type === 'folder' || type === 'space') {
    return { scope_type: type, scope_id: id };
  }
  return undefined;
};

// Puts each figure in place of its variable. Without figures for its scope (the feature is
// off, they are loading or failed, or the scope is not found) a variable shows nothing, so
// the rest of the block still reads. An unknown name is left as typed, so the admin sees the
// typo.
export const fillVariables = (
  html: string,
  figuresFor: (ref: ScopeRef) => IImpactStatsAttributes | undefined,
  formatNumber: (value: number) => string
) =>
  html.replace(
    VARIABLE,
    (variable, written: string | undefined, name: string) => {
      if (!isVariable(name)) return variable;
      const figures = figuresFor(toRef(written));
      return figures ? formatNumber(VARIABLES[name](figures)) : '';
    }
  );
