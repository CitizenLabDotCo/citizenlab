import { TagType } from 'api/analysis_tags/types';

import { Keys } from 'utils/cl-react-query/types';

import phaseAutoTagsKeys from './keys';

export type PhaseAutoTagsKeys = Keys<typeof phaseAutoTagsKeys>;

export interface IPhaseAutoTagsParams {
  phaseId: string;
  // The inputs whose taggings to send along.
  ideaIds?: string[];
}

// A tag of the phase's main analysis.
export interface IAutoTagData {
  id: string;
  type: 'auto_tag';
  attributes: {
    name: string;
    tag_type: TagType;
    // The inputs of the analysis with this tag.
    total_count: number;
  };
}

export interface IAutoTagging {
  id: string;
  input_id: string;
  tag_id: string;
}

export interface IPhaseAutoTags {
  data: IAutoTagData[];
  meta: {
    // Null while the phase has no main analysis.
    analysis_id: string | null;
    taggings: IAutoTagging[];
  };
}
