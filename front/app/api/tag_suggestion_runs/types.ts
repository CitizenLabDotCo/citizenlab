import { Keys } from 'utils/cl-react-query/types';

import tagSuggestionRunsKeys from './keys';

export type TagSuggestionRunsKeys = Keys<typeof tagSuggestionRunsKeys>;

export type TagSuggestionRunStatus =
  | 'queued'
  | 'in_progress'
  | 'succeeded'
  | 'failed';

// One group per suggested tag: an existing project tag, or a new tag name.
export type TagSuggestionGroup =
  | { topic_id: string; name?: undefined; input_ids: string[] }
  | { topic_id?: undefined; name: string; input_ids: string[] };

export interface ITagSuggestionRunData {
  id: string;
  type: 'tag_suggestion_run';
  attributes: {
    status: TagSuggestionRunStatus;
    // The inputs the run reads: the most recent ones when more were listed.
    inputs_count: number;
    total_count: number;
    suggest_new_tags: boolean;
    suggestions: TagSuggestionGroup[];
    // How each suggested input reads, once the run has succeeded.
    input_titles?: Record<string, string>;
    created_at: string;
  };
}

export interface ITagSuggestionRun {
  data: ITagSuggestionRunData;
}
