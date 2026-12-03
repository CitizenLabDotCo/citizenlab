import { IIdeaData } from 'api/ideas/types';

import { autoTopicIds } from '../utils';

export type TagsSave =
  | { kind: 'idea'; topicIds: string[] }
  | { kind: 'response'; addTagIds: string[]; removeTagIds: string[] };

// Ideas keep saving their tags as an idea update, which logs the change in
// their activity. The update sets all its tags, so it keeps the auto tags,
// which show apart. A survey response has no topics question on its form, so
// its tags are added and removed through the tags endpoint.
export const tagsSave = (
  idea: IIdeaData,
  current: string[],
  next: string[]
): TagsSave =>
  idea.attributes.supports_public_visibility
    ? { kind: 'idea', topicIds: [...next, ...autoTopicIds(idea)] }
    : {
        kind: 'response',
        addTagIds: next.filter((id) => !current.includes(id)),
        removeTagIds: current.filter((id) => !next.includes(id)),
      };
