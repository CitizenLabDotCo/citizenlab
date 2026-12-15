import { useState } from 'react';

import useAddInputTopic from 'api/input_topics/useAddInputTopic';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

// The "Add tag" field under the project's tags. As in the phase's tag
// settings, a new tag has its name in the reader's language.
const useAddTag = (projectId: string) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const [name, setNameState] = useState('');
  const [error, setError] = useState<string>();
  const { mutate: addTag, isPending } = useAddInputTopic();

  const setName = (value: string) => {
    setNameState(value);
    setError(undefined);
  };

  const add = () =>
    addTag(
      {
        projectId,
        title_multiloc: { [locale]: name.trim() },
        description_multiloc: {},
      },
      {
        onSuccess: () => setNameState(''),
        onError: () => setError(formatMessage(messages.tagChangeFailed)),
      }
    );

  return { name, setName, error, add, isPending };
};

export default useAddTag;
