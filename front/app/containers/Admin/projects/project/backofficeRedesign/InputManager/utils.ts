import { IIdeaData, TaggingSource, taggingSources } from 'api/ideas/types';

export const topicIds = (idea: IIdeaData) =>
  idea.relationships.input_topics?.data.map((topic) => topic.id) ?? [];

// The tags AI put on the input, which show apart from the others.
export const autoTopicIds = (idea: IIdeaData) =>
  idea.attributes.auto_topic_ids ?? [];

// Who set the tag on the input. Moderators get it from the server; for
// others every tag they see was set by a person.
export const topicSource = (idea: IIdeaData, topicId: string): TaggingSource =>
  idea.attributes.topic_sources?.[topicId] ??
  (autoTopicIds(idea).includes(topicId) ? 'ai' : 'manager');

export const isTaggingSource = (value: unknown): value is TaggingSource =>
  taggingSources.some((source) => source === value);

export const manualTopicIds = (idea: IIdeaData) =>
  topicIds(idea).filter((id) => !autoTopicIds(idea).includes(id));

export const phaseIds = (idea: IIdeaData) =>
  idea.relationships.phases.data.map((phase) => phase.id);

export const toggled = <T extends string>(values: T[], value: T) =>
  values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
