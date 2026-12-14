import { useState } from 'react';

import { IInputTopicData } from 'api/input_topics/types';
import useAddInputTopic from 'api/input_topics/useAddInputTopic';

import useAppConfigurationLocales, {
  createMultiloc,
} from 'hooks/useAppConfigurationLocales';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { isTagNameTaken } from './tagNames';

// The "Add tag" field under a list of the project's tags: its name, why it
// can't be added, and adding it.
const useAddTag = (
  projectId: string,
  topics: IInputTopicData[],
  onAdded?: (tag: IInputTopicData) => void
) => {
  const { formatMessage } = useIntl();
  const locales = useAppConfigurationLocales();
  const [name, setNameState] = useState('');
  const [error, setError] = useState<string>();
  const { mutate: addTag, isPending } = useAddInputTopic();

  const setName = (value: string) => {
    setNameState(value);
    setError(undefined);
  };

  const add = () => {
    const trimmed = name.trim();
    if (isTagNameTaken(trimmed, topics)) {
      setError(formatMessage(messages.tagNameTaken));
      return;
    }

    // A tag added here has a name, not a translation, as Auto-tag makes
    // them, and starts internal: a manager shows it to residents.
    addTag(
      {
        projectId,
        title_multiloc: createMultiloc(
          (locales ?? []).slice(0, 1),
          () => trimmed
        ),
        description_multiloc: {},
        internal: true,
      },
      {
        onSuccess: (tag) => {
          setNameState('');
          onAdded?.(tag.data);
        },
        onError: () => setError(formatMessage(messages.tagChangeFailed)),
      }
    );
  };

  return { name, setName, error, add, isPending };
};

export default useAddTag;
