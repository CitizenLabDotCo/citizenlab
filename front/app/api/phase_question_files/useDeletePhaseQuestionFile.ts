import { useMutation } from '@tanstack/react-query';
import { CLErrorsWrapper } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

interface DeletePhaseQuestionFile {
  phaseId: string;
  id: string;
}

const deletePhaseQuestionFile = ({ phaseId, id }: DeletePhaseQuestionFile) =>
  fetcher({
    path: `/phases/${phaseId}/question_files/${id}`,
    action: 'delete',
  });

/** Removes an uploaded file that was not sent with a question. */
const useDeletePhaseQuestionFile = () =>
  useMutation<unknown, CLErrorsWrapper, DeletePhaseQuestionFile>({
    mutationFn: deletePhaseQuestionFile,
  });

export default useDeletePhaseQuestionFile;
