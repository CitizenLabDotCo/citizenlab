import useInputTopics from 'api/input_topics/useInputTopics';

import useLocalize from 'hooks/useLocalize';

import { largestTagId } from './suggestions';

// The name of the tag on the most inputs of the phase.
const useTopTag = (
  projectId: string,
  tagCounts: Record<string, number> | undefined
) => {
  const localize = useLocalize();
  const { data: topics } = useInputTopics(projectId);
  const id = largestTagId(tagCounts);
  const topic = topics?.data.find((item) => item.id === id);

  return topic && localize(topic.attributes.full_title_multiloc);
};

export default useTopTag;
