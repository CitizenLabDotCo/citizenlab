import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseQuestionPreCheckKeys from './keys';
import {
  IPhaseQuestionPreCheck,
  PhaseQuestionPreCheckKeys,
  PreCheckParameters,
} from './types';

const fetchPreCheck = ({
  phaseId,
  chatId,
  filters,
  fileIds,
}: PreCheckParameters) =>
  fetcher<IPhaseQuestionPreCheck>({
    path: `/phases/${phaseId}/questions/pre_check`,
    action: 'post',
    body: { chat_id: chatId, filters, file_ids: fileIds },
  });

/** Whether a question can be asked about these inputs, before it is written. */
const usePhaseQuestionPreCheck = (
  parameters: PreCheckParameters,
  { enabled }: { enabled: boolean }
) =>
  useQuery<
    IPhaseQuestionPreCheck,
    CLErrors,
    IPhaseQuestionPreCheck,
    PhaseQuestionPreCheckKeys
  >({
    queryKey: phaseQuestionPreCheckKeys.item(parameters),
    queryFn: () => fetchPreCheck(parameters),
    enabled,
  });

export default usePhaseQuestionPreCheck;
