import { IIdeaData, TaggingSource } from 'api/ideas/types';
import useInputTopics from 'api/input_topics/useInputTopics';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { isInternal } from './useTagOptions';
import { topicIds, topicSource } from './utils';

export interface TagChip {
  id: string;
  label: string;
  source: TaggingSource;
  // A person, or the assistant's star in AI ink; a lock on an internal tag.
  icon: 'user-16' | 'sparkle-16';
  iconTone: 'ai' | undefined;
  endIcon: { name: 'lock-16'; label: string } | undefined;
}

// The input's tags for its Tags cell and side panel row: the ones a person
// set first, then the ones AI set, each saying who set it and whether
// residents see it. `ids`: the tags to show instead of the saved ones, such
// as those just picked; a tag the input doesn't have yet counts as a
// manager's.
const useTagChips = (idea: IIdeaData, ids = topicIds(idea)): TagChip[] => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { data: topics } = useInputTopics(idea.relationships.project.data.id);
  const all = topics?.data ?? [];

  const chips = all
    .filter((topic) => ids.includes(topic.id))
    .map((topic): TagChip => {
      const source = topicIds(idea).includes(topic.id)
        ? topicSource(idea, topic.id)
        : 'manager';
      return {
        id: topic.id,
        label: localize(topic.attributes.full_title_multiloc),
        source,
        icon: source === 'ai' ? 'sparkle-16' : 'user-16',
        iconTone: source === 'ai' ? 'ai' : undefined,
        endIcon: isInternal(topic, all)
          ? { name: 'lock-16', label: formatMessage(messages.internalTagMark) }
          : undefined,
      };
    });

  return [
    ...chips.filter((chip) => chip.source !== 'ai'),
    ...chips.filter((chip) => chip.source === 'ai'),
  ];
};

export default useTagChips;
