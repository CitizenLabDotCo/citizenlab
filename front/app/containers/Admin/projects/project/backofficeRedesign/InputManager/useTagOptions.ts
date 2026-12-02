import useInputTopics from 'api/input_topics/useInputTopics';

import useLocalize from 'hooks/useLocalize';

import { Option } from './OptionList';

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
