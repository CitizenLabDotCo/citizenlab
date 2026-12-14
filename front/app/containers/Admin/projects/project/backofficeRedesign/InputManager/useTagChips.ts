import { IIdeaData, TaggingSource } from 'api/ideas/types';
import useInputTopics from 'api/input_topics/useInputTopics';

import useLocalize from 'hooks/useLocalize';

import { topicIds, topicSource } from './utils';

export interface TagChip {
  id: string;
  label: string;
  source: TaggingSource;
}

// The input's tags for its Tags and Auto tags cells and side panel rows, each
// saying who set it. `ids`: the tags to show instead of the saved ones, such
// as those just picked; a tag the input doesn't have yet counts as a
// manager's.
const useTagChips = (idea: IIdeaData, ids = topicIds(idea)): TagChip[] => {
  const localize = useLocalize();
  const { data: topics } = useInputTopics(idea.relationships.project.data.id);

  return (topics?.data ?? [])
    .filter((topic) => ids.includes(topic.id))
    .map((topic) => ({
      id: topic.id,
      label: localize(topic.attributes.full_title_multiloc),
      source: topicIds(idea).includes(topic.id)
        ? topicSource(idea, topic.id)
        : 'manager',
    }));
};

export default useTagChips;
