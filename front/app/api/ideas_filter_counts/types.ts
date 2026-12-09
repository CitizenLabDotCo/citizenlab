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
      /** The public tags, without their auto tags: the tags as residents see them. */
      public_input_topic_id: {
        [key: string]: number;
      };
      /** Per tag, the inputs a person tagged and the ones AI tagged. Only sent to moderators of every counted input. */
      input_topic_id_by_people?: {
        [key: string]: number;
      };
      input_topic_id_by_ai?: {
        [key: string]: number;
      };
      /** Inputs per source of their tags. */
      tag_source?: {
        [source: string]: number;
      };
      assignee_id?: {
        [key: string]: number;
      };
      /** Only sent to moderators of every counted input. */
      channel?: {
        [channel: string]: number;
      };
      /** Only sent to moderators of every counted input. */
      likely_spam?: number;
      /** What Auto-tag found out. Only sent to moderators of every counted input. */
      sentiment?: {
        [sentiment: string]: number;
      };
      language?: {
        [language: string]: number;
      };
      controversial?: {
        true?: number;
        false?: number;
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
