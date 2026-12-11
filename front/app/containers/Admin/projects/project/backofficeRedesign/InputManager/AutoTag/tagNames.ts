import { IInputTopicData } from 'api/input_topics/types';

// Names compare without case and surrounding spaces, on any of a tag's
// titles, as the server does when Auto-tag reuses a tag by name.
const normalized = (name: string) => name.trim().toLowerCase();

/** Whether a top-level project tag other than `exceptId` has this name. */
export const isTagNameTaken = (
  name: string,
  topics: IInputTopicData[],
  exceptId?: string
) =>
  topics.some(
    (topic) =>
      topic.id !== exceptId &&
      topic.attributes.depth === 0 &&
      Object.values(topic.attributes.title_multiloc).some(
        (title) => !!title && normalized(title) === normalized(name)
      )
  );
