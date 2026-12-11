import { IIdeaData } from 'api/ideas/types';
import useInputTopics from 'api/input_topics/useInputTopics';

import useLocalize from 'hooks/useLocalize';

import { autoTopicIds, topicIds } from './utils';

export interface TagChip {
  id: string;
  label: string;
  // Set by Auto-tag rather than by hand.
  isAuto: boolean;
}

// The input's tags for its Tags and Auto tags cells and side panel rows, each
// saying whether Auto-tag set it. `ids`: the tags to show instead of the saved
// ones, such as those just picked; a tag the input doesn't have yet is set by
// hand.
const useTagChips = (idea: IIdeaData, ids = topicIds(idea)): TagChip[] => {
  const localize = useLocalize();
  const { data: topics } = useInputTopics(idea.relationships.project.data.id);

  return (topics?.data ?? [])
    .filter((topic) => ids.includes(topic.id))
    .map((topic) => ({
      id: topic.id,
      label: localize(topic.attributes.full_title_multiloc),
      isAuto: autoTopicIds(idea).includes(topic.id),
    }));
};

export default useTagChips;
