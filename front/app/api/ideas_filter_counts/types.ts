import { Sort, IIdeaQueryParameters } from 'api/ideas/types';

import { Keys } from 'utils/cl-react-query/types';

import ideaFilterCountsKeys from './keys';

export type IdeaFilterCountsKeys = Keys<typeof ideaFilterCountsKeys>;

export interface IIdeasFilterCounts {
  data: {
    type: 'filter_counts';
    attributes: {
      idea_status_id: {
        [key: string]: number;
      };
      area_id: {
        [key: string]: number;
      };
      input_topic_id: {
        [key: string]: number;
      };
      assignee_id?: {
        [key: string]: number;
      };
      /** Per tag of the phase's main analysis. Only sent to moderators. */
      auto_tag_id?: {
        [tagId: string]: number;
      };
      /** Only sent to moderators of every counted input. */
      channel?: {
        [channel: string]: number;
      };
      /** Only sent to moderators of every counted input. */
      likely_spam?: number;
      /** The comments posted since `commented_after`, when it is set. */
      new_comments?: number;
      /**
       * Inputs per answer of their author to the gender and domicile
       * registration fields, by field id and option key; `_blank` is no
       * answer. Only sent to moderators of every counted input.
       */
      author_custom_field_answers?: {
        [fieldId: string]: {
          [optionKey: string]: number;
        };
      };
      custom_field_answers?: {
        [fieldId: string]: {
          [optionKey: string]: number;
        };
      };
      total: number;
    };
  };
}

export interface IIdeasFilterCountsQueryParameters
  extends Omit<
    IIdeaQueryParameters<string | string[]>,
    'page[number]' | 'page[size]' | 'sort'
  > {
  sort?: Sort;
}
