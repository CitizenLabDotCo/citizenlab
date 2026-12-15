import { CLErrorsWrapper, IRelationship, Multiloc } from 'typings';

import { IdeaChannel } from 'api/ideas/types';
import { UserDataCollection } from 'api/permissions/types';
import { PhaseActionDescriptors } from 'api/projects/types';

import { Keys } from 'utils/cl-react-query/types';

import phasesKeys from './keys';

export type PhasesKeys = Keys<typeof phasesKeys>;

export type TPhases = IPhaseData[] | undefined | null | Error;

export interface IPhaseData {
  id: string;
  type: 'phase';
  attributes: IPhaseAttributes;
  relationships: {
    permissions: {
      data: IRelationship[];
    };
    project: {
      data: IRelationship;
    };
    user_basket?: {
      data: IRelationship | null;
    };
    manual_voters_last_updated_by?: {
      data: IRelationship | null;
    };
    report?: {
      data: IRelationship | null;
    };
  };
}

export type SetupReviewCard =
  | 'input_term'
  | 'demographics'
  | 'form'
  | 'survey_method'
  | 'survey_placement'
  | 'voting_method'
  | 'views'
  | 'sorting'
  | 'participant_actions'
  | 'proposal_requirements'
  | 'tags';

// The channels a manager turns on or off per phase. Online and phone are
// always on.
// Keeps the literal types while checking every entry is a channel (written
// without `satisfies`, which the dead code check misreads as exports).
const ideaChannelList = <T extends readonly IdeaChannel[]>(channels: T) =>
  channels;

export const phaseChannels = ideaChannelList([
  'paper',
  'spreadsheet',
  'email',
  'whatsapp',
  'audio',
  'sms',
] as const);

export type PhaseChannel = (typeof phaseChannels)[number];

export interface IPhaseAttributes {
  reviewed_setup_cards?: SetupReviewCard[];
  /** The channels that are on. Only sent to moderators of the project. */
  channels?: PhaseChannel[];
  voting_filtering_enabled: boolean;
  placement_type: PhasePlacementType;
  title_multiloc: Multiloc;
  description_multiloc: Multiloc;
  draft_description_multiloc: Multiloc;
  start_at: string;
  end_at: string | null;
  input_term: InputTerm;
  created_at: string;
  updated_at: string;
  participation_method: ParticipationMethod;
  submission_enabled: boolean;
  autoshare_results_enabled?: boolean;
  commenting_enabled: boolean;
  reacting_enabled: boolean;
  reacting_like_method: 'limited' | 'unlimited';
  reacting_like_limited_max: number;
  reacting_dislike_method: 'limited' | 'unlimited';
  allow_anonymous_participation: boolean;
  reacting_dislike_enabled: boolean;
  reacting_dislike_limited_max: number;
  presentation_mode: PresentationMode;
  available_views?: PresentationMode[];
  survey_service?: TSurveyService | null;
  survey_embed_url?: string | null;
  survey_popup_frequency?: number | null;
  poll_anonymous?: boolean;
  ideas_order?: IdeaSortMethod;
  document_annotation_embed_url?: string | null;
  custom_form_persisted?: boolean;
  voting_method?: VotingMethod | null;
  vote_term?: VoteTerm; // Some existing phases in reports JSON may not have this defined.
  voting_min_total?: number | null;
  voting_max_total?: number | null;
  voting_min_selected_options?: number | null;
  voting_max_votes_per_idea?: number | null;
  ideas_count: number;
  baskets_count: number;
  /** For budgeting it's: for each idea multiply price of the idea
   * with the idea's baskets_count, then sum all those to get the total idea votes for the phase  */
  votes_count: number;
  manual_votes_count: number;
  total_votes_amount: number;
  report_public: boolean;
  native_survey_title_multiloc?: Multiloc;
  native_survey_button_multiloc?: Multiloc;
  allow_multiple_responses?: boolean;
  prescreening_mode?: PrescreeningMode;
  /** The prescreening_mode reduced to what the platform's feature flags permit. A phase
   * can carry a prescreening_mode on a platform without the screening feature (tenant
   * templates and project copies bring the value across), in which case the back end
   * ignores it and this is null. Use this, not prescreening_mode, to decide whether
   * screening is in effect. */
  effective_prescreening_mode?: PrescreeningMode | null;
  manual_voters_amount?: number;
  similarity_enabled?: boolean;
  similarity_threshold_title?: number | null;
  similarity_threshold_body?: number | null;
  supports_form_logic: boolean;
  supports_public_visibility: boolean;
  user_data_collection: UserDataCollection;
  user_fields_in_form_enabled: boolean;
  action_descriptors: PhaseActionDescriptors;
}

export interface IPhases {
  data: IPhaseData[];
}

export interface IPhase {
  data: IPhaseData;
}

export interface IUpdatedPhaseProperties {
  project_id?: string;
  placement_type?: PhasePlacementType;
  title_multiloc?: Multiloc;
  description_multiloc?: Multiloc;
  draft_description_multiloc?: Multiloc;
  input_term?: InputTerm;
  start_at?: string;
  end_at?: string | null;
  participation_method?: ParticipationMethod;
  voting_method?: VotingMethod | null;
  voting_min_selected_options?: number | null;
  submission_enabled?: boolean | null;
  commenting_enabled?: boolean | null;
  autoshare_results_enabled?: boolean | null;
  reacting_enabled?: boolean | null;
  reacting_like_method?: 'limited' | 'unlimited' | null;
  reacting_dislike_method?: 'limited' | 'unlimited' | null;
  reacting_like_limited_max?: number | null;
  reacting_dislike_enabled?: boolean | null;
  reacting_dislike_limited_max?: number | null;
  reacting_threshold?: number | null;
  presentation_mode?: 'card' | 'map' | 'feed' | null;
  available_views?: PresentationMode[] | null;
  voting_min_total?: number | null;
  voting_max_total?: number | null;
  voting_max_votes_per_idea?: number | null;
  voting_filtering_enabled?: boolean | null;
  vote_term?: VoteTerm;
  survey_service?: TSurveyService | null;
  survey_embed_url?: string | null;
  survey_popup_frequency?: number | null;
  poll_anonymous?: boolean;
  ideas_order?: IdeaSortMethod;
  document_annotation_embed_url?: string | null;
  native_survey_title_multiloc?: Multiloc;
  native_survey_button_multiloc?: Multiloc;
  allow_multiple_responses?: boolean;
  prescreening_mode?: PrescreeningMode | null;
  allow_anonymous_participation?: boolean;
  expire_days_limit?: number;
  manual_voters_amount?: number;
  similarity_enabled?: boolean | null;
  similarity_threshold_title?: number | null;
  similarity_threshold_body?: number | null;
  channels?: PhaseChannel[];
}

export interface AddPhaseObject extends IUpdatedPhaseProperties {
  projectId: string;
  reviewed_setup_cards?: SetupReviewCard[];
}

export interface UpdatePhaseObject extends IUpdatedPhaseProperties {
  phaseId: string;
  timeline_phase_dates?: {
    id: string;
    start_at?: string;
    end_at?: string | null;
  }[];
}

export const surveyServices = [
  'typeform',
  'survey_xact',
  'survey_monkey',
  'google_forms',
  'enalyzer',
  'qualtrics',
  'smart_survey',
  'microsoft_forms',
  'snap_survey',
] as const;

export type TSurveyService = (typeof surveyServices)[number];

export const participationMethods = [
  'ideation',
  'common_ground',
  'information',
  'native_survey',
  'community_monitor_survey',
  'survey',
  'voting',
  'poll',
  'volunteering',
  'document_annotation',
  'proposals',
] as const;

export type ParticipationMethod = (typeof participationMethods)[number];

export type PhasePlacementType = 'on_timeline' | 'standalone';

export type PhasePlacementFilter = PhasePlacementType | 'all';

export type VotingMethod = 'budgeting' | 'multiple_voting' | 'single_voting';

export type VoteTerm = 'vote' | 'point' | 'token' | 'credit' | 'percent';

export const ideaSortMethods = [
  'trending',
  'comments_count',
  'random',
  'popular',
  'new',
  '-new',
  'status_priority',
] as const;

export type IdeaSortMethod = (typeof ideaSortMethods)[number];

export type InputTerm =
  | 'idea'
  | 'option'
  | 'project'
  | 'question'
  | 'issue'
  | 'contribution'
  | 'proposal'
  | 'initiative'
  | 'petition'
  | 'comment'
  | 'response'
  | 'suggestion'
  | 'topic'
  | 'post'
  | 'story'
  | 'observation';

export const presentationModes = ['card', 'map', 'feed'] as const;
export type PresentationMode = (typeof presentationModes)[number];

export type PrescreeningMode = 'flagged_only' | 'all';

export interface PhaseUpdateError extends CLErrorsWrapper {
  meta?: { phase_id: string };
}
