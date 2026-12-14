import { useState } from 'react';

import useAddAnalysisTag from 'api/analysis_tags/useAddAnalysisTag';
import useInvalidateAutoTags from 'api/phase_auto_tags/useInvalidateAutoTags';

import { useIntl } from 'utils/cl-intl';

import { isNameTaken, isNoAnalysis } from './analysisErrors';
import messages from './messages';

const errorMessage = (error: unknown) => {
  if (isNameTaken(error)) return messages.tagNameTaken;
  if (isNoAnalysis(error)) return messages.noAnalysis2;
  return messages.tagChangeFailed;
};

// The "Add tag" field of By label: a tag of the phase's main analysis, as in
// the AI analysis's auto-tagging dialog.
const useAddAutoTag = (
  ensureAnalysis: () => Promise<string>,
  onAdded: (tagId: string) => void
) => {
  const { formatMessage } = useIntl();
  const [name, setNameState] = useState('');
  const [error, setError] = useState<string>();
  const { mutateAsync: addTag, isPending } = useAddAnalysisTag();
  const invalidateAutoTags = useInvalidateAutoTags();

  const setName = (value: string) => {
    setNameState(value);
    setError(undefined);
  };

  const add = async () => {
    try {
      const analysisId = await ensureAnalysis();
      const tag = await addTag({ analysisId, name: name.trim() });
      setNameState('');
      invalidateAutoTags();
      onAdded(tag.data.id);
    } catch (addError) {
      setError(formatMessage(errorMessage(addError)));
    }
  };

  return { name, setName, error, add, isPending };
};

export default useAddAutoTag;
