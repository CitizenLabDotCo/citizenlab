import { IIdeaData } from 'api/ideas/types';
import { IAutoTagData } from 'api/phase_auto_tags/types';

export const topicIds = (idea: IIdeaData) =>
  idea.relationships.input_topics?.data.map((topic) => topic.id) ?? [];

export const phaseIds = (idea: IIdeaData) =>
  idea.relationships.phases.data.map((phase) => phase.id);

export const toggled = <T extends string>(values: T[], value: T) =>
  values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];

// Whether inputs of the phase have one of its own auto tags. The counts can
// hold tags of other analyses, so only the phase's tags count.
export const hasAutoTaggedInputs = (
  autoTags: IAutoTagData[],
  counts: Record<string, number> | undefined
) => autoTags.some((tag) => (counts?.[tag.id] ?? 0) > 0);
