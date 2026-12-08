import { IInputTopicData } from 'api/input_topics/types';
import useInputTopics from 'api/input_topics/useInputTopics';

import { isInternal } from './useTagOptions';

// The project's internal tags: Auto-tag puts its tags there, and managers add
// and rename them in the Auto-tag card. Residents never see them.
const useAutoTags = (projectId: string): IInputTopicData[] => {
  const { data: topics } = useInputTopics(projectId);
  const all = topics?.data ?? [];

  return all.filter((topic) => isInternal(topic, all));
};

export default useAutoTags;
