import { IInputTopicData } from 'api/input_topics/types';
import useInputTopics from 'api/input_topics/useInputTopics';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { Option } from './OptionList';

// A subtag of an internal tag is internal too.
export const isInternal = (
  topic: IInputTopicData,
  topics: IInputTopicData[]
) => {
  const parentId = topic.relationships.parent?.data?.id;
  const parent = topics.find(({ id }) => id === parentId);
  return topic.attributes.internal || !!parent?.attributes.internal;
};

// The project's tags, which managers put on ideas and survey responses alike.
// Internal tags say so in their label, so chips, pickers and filters show it.
const useTagOptions = (projectId: string): Option[] => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { data: topics } = useInputTopics(projectId);
  const all = topics?.data ?? [];

  return all.map((topic) => {
    const tagName = localize(topic.attributes.full_title_multiloc);
    return {
      value: topic.id,
      label: isInternal(topic, all)
        ? formatMessage(messages.internalTagLabel, { tagName })
        : tagName,
    };
  });
};

export default useTagOptions;
