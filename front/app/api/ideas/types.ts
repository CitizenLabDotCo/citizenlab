import { ILinks, IRelationship, Multiloc } from 'typings';

import { Agreement } from 'api/common_ground/types';
import { IIdeaImageData } from 'api/idea_images/types';
import { IInputTopicData } from 'api/input_topics/types';
import { IdeaSortMethod } from 'api/phases/types';
import { PublicationStatus as ProjectPublicationStatus } from 'api/projects/types';
import { IUserData } from 'api/users/types';

import {
  ActionDescriptorFutureEnabled,
  IdeaCommentingDisabledReason,
  IdeaEditingDisabledReason,
  IdeaReactingDisabledReason,
  IdeaVotingDisabledReason,
} from 'utils/actionDescriptors/types';
import { Keys } from 'utils/cl-react-query/types';
import { WeglotDataOrEmpty } from 'utils/weglot';

import ideasKeys from './keys';

export type IdeasKeys = Keys<typeof ideasKeys>;

export type IdeaPublicationStatus = 'draft' | 'published' | 'archived' | 'spam';

export const ideaSortValues = [
  'random',
  'new',
  '-new',
  'trending',
  '-trending',
  'popular',
  '-popular',
  'author_name',
  '-author_name',
  'title',
  '-title',
  'assignee',
  '-assignee',
  'agree_percent',
  '-agree_percent',
  'likes_count',
  '-likes_count',
  'dislikes_count',
  '-dislikes_count',
  'baskets_count',
  '-baskets_count',
  'status',
  '-status',
  'status_priority',
  'votes_count',
  '-votes_count',
  'total_votes',
  '-total_votes',
  'total_baskets',
  '-total_baskets',
  'manual_votes_amount',
  '-manual_votes_amount',
  'comments_count',
  '-comments_count',
  'budget',
  '-budget',
  'official_feedbacks_count',
  '-official_feedbacks_count',
] as const;

export type Sort = (typeof ideaSortValues)[number];

// How an input reached the platform. `spreadsheet` is an Excel or CSV import.
export const ideaChannels = [
  'online',
  'paper',
  'spreadsheet',
  'email',
  'whatsapp',
  'sms',
  'audio',
  'phone',
] as const;

export type IdeaChannel = (typeof ideaChannels)[number];

// Why an input is likely spam: the same text as an earlier input, one of many
// inputs sent within minutes, random letters, or mostly links.
export const spamReasons = [
  'duplicate',
  'burst',
  'gibberish',
  'links',
] as const;

export type SpamReason = (typeof spamReasons)[number];

type ReactingIdeaActionDescriptor =
  | { enabled: true; disabled_reason: null; cancelling_enabled: boolean }
  | {
      enabled: false;
      disabled_reason: IdeaReactingDisabledReason;
      cancelling_enabled: boolean;
    };

export interface IdeaQueryParameters {
  'page[number]': number;
  'page[size]': number;
  project_publication_status?: 'published';
  publication_status?: 'published';
  phase?: string;

  // filters
  sort?: IdeaSortMethod;
  search?: string;
  idea_status?: string;
  input_topics?: string[];
  custom_field_answers?: Record<string, string[]>;
}

export interface IIdeaData {
  id: string;
  type: string;
  attributes: {
    title_multiloc: Multiloc;
    body_multiloc: Multiloc;
    author_name: string | null;
    slug: string;
    publication_status: IdeaPublicationStatus;
    likes_count: number;
    dislikes_count: number;
    comments_count: number;
    internal_comments_count: number;
    /** Only sent to moderators of the input's project. */
    channel?: IdeaChannel;
    /** When a manager last changed a survey response's answers. Only sent to
     * moderators of the input's project. */
    edited_by_manager_at?: string | null;
    /** Only sent to moderators of the input's project. */
    likely_spam?: boolean;
    /** The reasons it is likely spam that no manager dismissed. Only sent to
     * moderators of the input's project. */
    spam_reasons?: SpamReason[];
    official_feedbacks_count: number;
    /** Defined for all ideas regardless of participation method.
     * For participation_method voting, this is used for all voting_methods,
     * even single_voting.
     */
    baskets_count: number;
    /** For voting_method budgeting we use the budget of the idea
     * times the number of picks/baskets */
    votes_count: number;
    location_point_geojson: GeoJSON.Point | null;
    location_description: string | null;
    budget: number | null;
    proposed_budget: number | null;
    created_at: string;
    updated_at: string;
    published_at: string | null;
    // For manual_votes_amount, in a PB phase this refers to the # offline baskets with this idea (I.e. # offline picks)
    // In the other voting methods, this refers to the total # offline votes cast for this idea.
    manual_votes_amount: number | null;
    // For total_votes, in a PB phase this refers to the total # baskets with this idea (I.e. Total # picks)
    // In the other voting methods, this refers to the total # votes cast on this idea.
    total_votes: number;
    action_descriptors: {
      reacting_idea: ReactingIdeaActionDescriptor & {
        up: ActionDescriptorFutureEnabled<IdeaReactingDisabledReason>;
        down: ActionDescriptorFutureEnabled<IdeaReactingDisabledReason>;
      };
      commenting_idea: ActionDescriptorFutureEnabled<IdeaCommentingDisabledReason>;
      // Confusingly, 'comment_reacting_idea' is an action descriptor, but
      // not an action, and it doesn't have its own granular permissions.
      // In other words, you can't specifically say that you don't want
      // people to be able to reaction on comments. This is instead derived from 'commenting_idea'.
      // Why is it an action descriptor then, and why don't we just use 'commenting_idea'?
      // Because of legacy reasons. Should be fixed in the future.
      // For now, just know that 'comment_reacting_idea' is just an action descriptor,
      // but not an action (so e.g. it can't be used in the authentication_requirements API).
      comment_reacting_idea: ActionDescriptorFutureEnabled<IdeaCommentingDisabledReason>;
      voting?: ActionDescriptorFutureEnabled<IdeaVotingDisabledReason>;
      editing_idea: ActionDescriptorFutureEnabled<IdeaEditingDisabledReason>;
    };
    anonymous: boolean;
    author_hash: string;
    /** False for inputs that are not public contributions, such as survey
     * responses. Those have no readable public page, so front-office actions
     * like reporting as spam do not apply to them. */
    supports_public_visibility: boolean;
    followers_count: number;
    reacting_threshold?: number;
    expires_at?: string;
    claim_token?: string;
    claim_token_expires_at?: string;
  };
  relationships: {
    assignee?: {
      data: IRelationship | null;
    };
    author?: {
      data: IRelationship | null;
    };
    idea_images: {
      data: IRelationship[] | null;
    };
    idea_status: {
      data: IRelationship | null;
    };
    ideas_phases: {
      data: {
        id: string;
        type: 'ideas_phase';
      }[];
    };
    phases: {
      data: IRelationship[];
    };
    creation_phase: {
      data: IRelationship | null;
    };
    project: {
      data: IRelationship;
    };
    input_topics?: {
      data: IRelationship[];
    };
    user_follower: {
      data: IRelationship | null;
    };
    user_reaction?: {
      data: IRelationship | null;
    };
    idea_import?: {
      data: IRelationship | null;
    };
    cosponsors?: {
      data: IRelationship[] | null;
    };
    manual_votes_last_updated_by?: {
      data: IRelationship | null;
    };
    /** The manager who typed in a response received offline. Moderators only. */
    typed_in_by?: {
      data: IRelationship | null;
    };
  };
}

export interface IIdeaAdd {
  publication_status?: IdeaPublicationStatus;
  title_multiloc?: Multiloc;
  author_id?: string | null;
  assignee_id?: string | null;
  idea_status_id?: string | null;
  body_multiloc?: Multiloc;
  topic_ids?: string[] | null;
  location_point_geojson?: GeoJSON.Point | null;
  location_description?: string | null;
  budget?: number | null;
  proposed_budget?: number | null;
  anonymous?: boolean;
  weglot_data?: WeglotDataOrEmpty;
}

export interface IIdeaUpdate {
  // All optional
  project_id?: string | null;
  title_multiloc?: Multiloc;
  author_id?: string | null;
  assignee_id?: string | null;
  idea_status_id?: string | null;
  body_multiloc?: Multiloc;
  topic_ids?: string[] | null;
  phase_ids?: string[] | null;
  location_point_geojson?: GeoJSON.Point | null;
  location_description?: string | null;
  budget?: number | null;
  proposed_budget?: number | null;
  anonymous?: boolean;
  idea_images_attributes?: { image: string }[];
  manual_votes_amount?: number | null;
  publication_status?: IdeaPublicationStatus;
  weglot_data?: WeglotDataOrEmpty;
}

export interface IIdeas {
  data: IIdeaData[];
  links: ILinks;
}

export interface IIdea {
  data: IIdeaData;
  /** Records its relationships point to, such as the author and the manager
   * who typed it in. Each endpoint chooses which it sends. */
  included?: (IUserData | IInputTopicData | IIdeaImageData)[];
}

export interface IIdeaQueryParameters<FilterValue = string> {
  sort?: Sort;
  /** Only these inputs, by id. */
  ideas?: string[];
  'page[number]'?: number;
  'page[size]'?: number;
  projects?: string[];
  phase?: string;
  /** Common ground statements in these buckets. Needs `phase`. */
  agreements?: Agreement[];
  added_by_participants?: boolean;
  content_warnings?: boolean;
  author?: string;
  search?: string;
  input_topics?: string[];
  /** Only inputs with one of these tags of the phase's main analysis. Moderators only. */
  auto_tags?: string[];
  idea_status?: FilterValue;
  custom_field_answers?: Record<string, string[]>;
  publication_status?: IdeaPublicationStatus;
  project_publication_status?: ProjectPublicationStatus;
  bounding_box?: number[];
  assignee?: FilterValue;
  feedback_needed?: boolean;
  official_feedback?: boolean;
  /** Only inputs published since this time (ISO 8601). */
  published_after?: string;
  /** Only inputs with a published comment posted since this time (ISO 8601). */
  commented_after?: string;
  /** Only inputs published on or after this date or time (ISO 8601). */
  published_at_from?: string;
  /** Only inputs published up to the end of this date, or before this time (ISO 8601). */
  published_at_to?: string;
  /** Only inputs with at least this many reactions (likes and dislikes). */
  reactions_from?: number;
  /** Only inputs with at most this many reactions (likes and dislikes). */
  reactions_to?: number;
  /** Only inputs with at least this many published comments. */
  comments_from?: number;
  /** Only inputs with at most this many published comments. */
  comments_to?: number;
  imported?: boolean;
  channels?: IdeaChannel[];
  likely_spam?: boolean;
  filter_can_moderate?: boolean;
  basket_id?: string;
  transitive?: boolean;
  /** Lists a survey phase's responses. Needs `phase`, `transitive: false` and moderation rights. */
  survey_responses?: boolean;
}

/**
 * Filters on the author's answer to a registration field, keyed
 * `author_custom_<field id>`: option keys (`null` for no answer), or
 * `_from` / `_to` bounds for a number. Moderators only: anyone else gets an
 * empty list. Kept apart from IIdeaQueryParameters, as an index signature
 * there would stop other parameter types from fitting it.
 */
export type IdeaAuthorParameters = {
  [key: `author_custom_${string}`]:
    | string
    | number
    | (string | null)[]
    | undefined;
};

export interface IIdeaApprovals {
  data: {
    type: 'idea_approvals';
    attributes: {
      approved: number;
      not_approved: number;
    };
  };
}
