import { Multiloc } from 'typings';

import { Keys } from 'utils/cl-react-query/types';

import phaseAutoInsightsKeys from './keys';

export type PhaseAutoInsightsKeys = Keys<typeof phaseAutoInsightsKeys>;

// What a heatmap counts: the ideas people post, their likes or dislikes, or
// the people who take part.
export type AutoInsightsUnit = 'inputs' | 'likes' | 'dislikes' | 'participants';

// A tag of the phase's main analysis.
export interface AutoInsightsTag {
  id: string;
  name: string;
}

// One answer to a demographic question, or a range of answers ("18 to 24").
export interface AutoInsightsBin {
  id: string;
  answer_multiloc: Multiloc;
}

export interface AutoInsightsCustomField {
  id: string;
  title_multiloc: Multiloc;
}

interface CellStatistics {
  count: number;
  // The count against the count expected from the rest of the heatmap: 1.57
  // is 57% more than average.
  lift: number;
  // Below 0.05, the difference is clear (statistically significant).
  p_value: number;
  // The ideas behind the count.
  idea_ids: string[];
}

export interface AutoInsightsFinding extends CellStatistics {
  unit: AutoInsightsUnit;
  tag: AutoInsightsTag;
  bin: AutoInsightsBin;
  custom_field: AutoInsightsCustomField;
}

export interface AutoInsightsCell extends CellStatistics {
  tag_id: string;
  bin_id: string;
}

export interface IPhaseAutoInsights {
  data: {
    id: string;
    type: 'phase_auto_insights';
    attributes: {
      participants_count: number;
      // Fewer than 30 participants in the project: no findings.
      enough_participants: boolean;
      tags_count: number;
      units: AutoInsightsUnit[];
      // The demographic questions of the phase that can be compared by.
      custom_fields: AutoInsightsCustomField[];
      // The most different from the average first.
      findings: AutoInsightsFinding[];
    };
  };
}

export interface IPhaseAutoInsightsHeatmap {
  data: {
    id: string;
    type: 'phase_auto_insights_heatmap';
    attributes: {
      unit: AutoInsightsUnit;
      custom_field: AutoInsightsCustomField;
      tags: AutoInsightsTag[];
      bins: AutoInsightsBin[];
      cells: AutoInsightsCell[];
    };
  };
}
