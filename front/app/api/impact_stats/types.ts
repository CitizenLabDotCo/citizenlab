import { InputStatusCode } from 'api/idea_statuses/types';

import { Keys } from 'utils/cl-react-query/types';

import impactStatsKeys from './keys';

export type ImpactStatsKeys = Keys<typeof impactStatsKeys>;

export type ImpactStatsScope =
  | { scope_type: 'platform' }
  | { scope_type: 'project' | 'folder' | 'space'; scope_id: string };

export type ImpactStatsCount =
  | 'participants'
  | 'ideas'
  | 'proposals'
  | 'survey_responses'
  | 'comments'
  | 'online_votes'
  | 'offline_votes'
  | 'events_held'
  | 'event_registrations'
  | 'projects_open'
  | 'projects_finished'
  | 'inputs_with_official_response';

export type IImpactStatsAttributes = Record<ImpactStatsCount, number> & {
  // A status no input has is left out.
  inputs_by_status: Partial<Record<InputStatusCode, number>>;
  calculated_at: string;
  // Another request is counting again: the figures are the previous ones.
  refreshing: boolean;
};

export interface IImpactStats {
  data: {
    type: 'impact_stats';
    attributes: IImpactStatsAttributes;
  };
}

// Why the figures cannot be shown. A project or folder in draft, or one only some people can
// see, is `not_found` too.
export type ImpactStatsProblem = 'not_found' | 'feature_off' | 'failed';
