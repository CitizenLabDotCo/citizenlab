import { IInputTopicData } from 'api/input_topics/types';
import useInputTopics from 'api/input_topics/useInputTopics';

import useLocalize from 'hooks/useLocalize';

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
const useTagOptions = (projectId: string): Option[] => {
  const localize = useLocalize();
  const { data: topics } = useInputTopics(projectId);

  return (topics?.data ?? []).map((topic) => ({
    value: topic.id,
    label: localize(topic.attributes.full_title_multiloc),
  }));
};

export default useTagOptions;
