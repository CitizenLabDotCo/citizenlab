import { IIdeaData, TaggingSource } from 'api/ideas/types';
import useInputTopics from 'api/input_topics/useInputTopics';

import useLocalize from 'hooks/useLocalize';

import { isInternal } from './useTagOptions';
import { topicIds, topicSource } from './utils';

export interface TagChip {
  id: string;
  label: string;
  source: TaggingSource;
  internal: boolean;
}

// The input's tags for its Tags cell: the ones a person set first, then the
// ones AI set, each saying who set it and whether residents see it.
const useTagChips = (idea: IIdeaData): TagChip[] => {
  const localize = useLocalize();
  const { data: topics } = useInputTopics(idea.relationships.project.data.id);
  const all = topics?.data ?? [];
  const ids = topicIds(idea);

  const chips = all
    .filter((topic) => ids.includes(topic.id))
    .map((topic) => ({
      id: topic.id,
      label: localize(topic.attributes.full_title_multiloc),
      source: topicSource(idea, topic.id),
      internal: isInternal(topic, all),
    }));

  return [
    ...chips.filter((chip) => chip.source !== 'ai'),
    ...chips.filter((chip) => chip.source === 'ai'),
  ];
};

export default useTagChips;
